import type {
  DesignSheet,
  DesignSheetCategory,
  DrawingUnit,
  ReconciliationIssue,
  RoofShape,
  RoofSheetType,
  UnifiedTakeoffRow,
  WallBlockType,
} from '../types/estimation';
import { uid } from './defaults';

export const CATEGORY_LABELS: Record<DesignSheetCategory, string> = {
  floor_plan: 'Floor Plan',
  section: 'Section',
  elevation: 'Elevation',
  roof_plan: 'Roof Plan',
  structural_detail: 'Structural / Foundation',
  schedule: 'Schedule (Doors/Windows/Finishes)',
};

export const SCOPE_PRESETS = [
  'Ground Floor',
  '1st Floor',
  '2nd Floor',
  '3rd Floor',
  'Penthouse',
  'Roof',
  'Substructure',
  'Whole Building',
];

export const UNIT_LABELS: Record<DrawingUnit | 'auto', string> = {
  auto: 'Auto Detect',
  mm: 'Millimeters (mm)',
  cm: 'Centimeters (cm)',
  m: 'Meters (m)',
  ft_in: 'Feet & Inches (ft/in)',
  unknown: 'Unknown',
};

const UNIT_TO_METER_RATIO: Record<Exclude<DrawingUnit, 'unknown'>, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  ft_in: 0.3048,
};

export function computeUnitRescaleFactor(
  fromUnit: DrawingUnit,
  toUnit: DrawingUnit
): number | null {
  if (fromUnit === 'unknown' || toUnit === 'unknown' || fromUnit === toUnit) return null;
  const fromRatio = UNIT_TO_METER_RATIO[fromUnit];
  const toRatio = UNIT_TO_METER_RATIO[toUnit];
  if (!fromRatio || !toRatio) return null;
  return toRatio / fromRatio;
}

export function rescaleDesignSheet(sheet: DesignSheet, factor: number): DesignSheet {
  if (!Number.isFinite(factor) || factor <= 0 || factor === 1) return sheet;
  const areaFactor = factor * factor;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const round3 = (n: number) => Math.round(n * 1000) / 1000;

  return {
    ...sheet,
    appliedScaleFactor: (sheet.appliedScaleFactor ?? 1) * factor,
    overallLengthM: sheet.overallLengthM ? round2(sheet.overallLengthM * factor) : null,
    overallWidthM: sheet.overallWidthM ? round2(sheet.overallWidthM * factor) : null,
    footprintAreaM2: sheet.footprintAreaM2 ? round2(sheet.footprintAreaM2 * areaFactor) : null,
    walls: sheet.walls.map((w) => ({
      ...w,
      lengthM: round2(w.lengthM * factor),
      heightM: round2(w.heightM * factor),
    })),
    openings: sheet.openings.map((o) => ({
      ...o,
      widthM: round2(o.widthM * factor),
      heightM: round2(o.heightM * factor),
      sillHeightM: o.sillHeightM ? round2(o.sillHeightM * factor) : o.sillHeightM,
    })),
    heights: {
      ...sheet.heights,
      floorToFloorHeightM: sheet.heights.floorToFloorHeightM
        ? round2(sheet.heights.floorToFloorHeightM * factor)
        : null,
      clearWallHeightM: sheet.heights.clearWallHeightM
        ? round2(sheet.heights.clearWallHeightM * factor)
        : null,
      slabThicknessM: sheet.heights.slabThicknessM
        ? round3(sheet.heights.slabThicknessM * factor)
        : null,
      foundationDepthM: sheet.heights.foundationDepthM
        ? round2(sheet.heights.foundationDepthM * factor)
        : null,
      substructureWallHeightM: sheet.heights.substructureWallHeightM
        ? round2(sheet.heights.substructureWallHeightM * factor)
        : null,
      roofRiseM: sheet.heights.roofRiseM ? round2(sheet.heights.roofRiseM * factor) : null,
      parapetOrGableHeightM: sheet.heights.parapetOrGableHeightM
        ? round2(sheet.heights.parapetOrGableHeightM * factor)
        : null,
    },
    roofWings: sheet.roofWings.map((rw) => ({
      ...rw,
      spanM: round2(rw.spanM * factor),
      lengthM: round2(rw.lengthM * factor),
      overhangM: round2(rw.overhangM * factor),
    })),
    structuralMembers: sheet.structuralMembers.map((sm) => ({
      ...sm,
      lengthM: round2(sm.lengthM * factor),
      widthM: round2(sm.widthM * factor),
      depthOrThicknessM: round3(sm.depthOrThicknessM * factor),
    })),
    finishesSpecs: sheet.finishesSpecs.map((fs) => ({
      ...fs,
      areaM2: fs.areaM2 ? round2(fs.areaM2 * areaFactor) : null,
    })),
  };
}

export function inferSheetMetadataFromFilename(
  fileName: string,
  sheetIndex: number,
  textHint?: string,
  pageNumber?: number
): {
  category: DesignSheetCategory;
  scopeTag: string;
  sheetCode: string;
  title: string;
} {
  const hintLower = (textHint || '').toLowerCase();
  const fileLower = fileName.toLowerCase();
  const combined = `${hintLower} ${fileLower}`;
  const cleanBase = fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();

  let category: DesignSheetCategory = 'floor_plan';
  if (/door\s*sched|window\s*sched|finish\s*sched|bar\s*bending|rebar\s*sched|\bschedule\b|\bbbs\b/.test(combined)) {
    category = 'schedule';
  } else if (/roof\s*plan|roof\s*layout|truss\s*plan|eaves\s*plan/.test(combined)) {
    category = 'roof_plan';
  } else if (/cross[\s_-]*sect|section\s+[a-z0-9]|sectional|\bsection\b/.test(combined)) {
    category = 'section';
  } else if (/front\s*elev|rear\s*elev|side\s*elev|approach\s*view|\belevation\b|\bfacade\b/.test(combined)) {
    category = 'elevation';
  } else if (/foundation\s*layout|foundation\s*plan|footing\s*detail|pad\s*detail|column\s*layout|beam\s*layout|slab\s*detail|structural|\bfdn\b/.test(combined)) {
    category = 'structural_detail';
  }

  let scopeTag = 'Whole Building';
  if (/ground\s*floor|\bgf\b|level\s*0/.test(combined)) scopeTag = 'Ground Floor';
  else if (/1st\s*floor|first\s*floor|upper\s*floor|\bff\b|level\s*1/.test(combined)) scopeTag = '1st Floor';
  else if (/2nd\s*floor|second\s*floor|\bsf\b|level\s*2/.test(combined)) scopeTag = '2nd Floor';
  else if (/3rd\s*floor|third\s*floor|penthouse/.test(combined)) scopeTag = 'Penthouse';
  else if (/substruct|foundation|footing|pad\s*base|plinth/.test(combined)) scopeTag = 'Substructure';
  else if (category === 'roof_plan' || /\broof\b/.test(combined)) scopeTag = 'Roof';
  else if (category === 'floor_plan') {
    scopeTag = sheetIndex === 0 ? 'Ground Floor' : `Floor ${sheetIndex}`;
  }

  const prefixMap: Record<DesignSheetCategory, string> = {
    floor_plan: 'A-1',
    roof_plan: 'A-2',
    section: 'A-3',
    elevation: 'A-4',
    structural_detail: 'S-1',
    schedule: 'Q-1',
  };
  const sheetCode = `${prefixMap[category]}${String(sheetIndex + 1).padStart(2, '0')}`;
  const pageSuffix = pageNumber && pageNumber > 0 ? ` — Page ${pageNumber}` : '';
  const inferredTitle =
    hintLower && (category !== 'floor_plan' || scopeTag !== 'Whole Building')
      ? `${scopeTag === 'Whole Building' ? '' : `${scopeTag} `}${CATEGORY_LABELS[category]}${pageSuffix}`.trim()
      : `${cleanBase || `${scopeTag} ${CATEGORY_LABELS[category]}`}${pageSuffix}`;

  return { category, scopeTag, sheetCode, title: inferredTitle };
}

function normalizeScopeKey(scope: string): string {
  const s = scope.toLowerCase().trim();
  if (/ground|gf|00/.test(s)) return 'ground_floor';
  if (/1st|first|ff/.test(s)) return 'first_floor';
  if (/2nd|second|sf/.test(s)) return 'second_floor';
  if (/3rd|third|pent/.test(s)) return 'third_floor';
  if (/roof/.test(s)) return 'roof';
  if (/substruct|found/.test(s)) return 'substructure';
  if (/whole|all|general|building/.test(s)) return 'whole_building';
  return s.replace(/\s+/g, '_');
}

function sheetDisplayName(s: DesignSheet): string {
  return s.sheetCode ? `${s.sheetCode} ${s.title}` : s.title;
}

function resolveBlockType(
  guess: DesignSheet['walls'][number]['blockGuess'],
  role: DesignSheet['walls'][number]['wallRole']
): WallBlockType {
  if (guess !== 'unknown') return guess;
  return role === 'external' ? '9inch_hollow' : '6inch_hollow';
}

function formatBlockLabel(bt: WallBlockType): string {
  switch (bt) {
    case '9inch_hollow':
      return '9" Hollow (225mm)';
    case '9inch_solid':
      return '9" Solid (225mm)';
    case '6inch_hollow':
      return '6" Hollow (150mm)';
    case '5inch':
      return '5" Block (125mm)';
    case 'brick':
      return 'Brickwork';
  }
}

function estimateFootprintFromSheet(s: DesignSheet): number {
  if (s.footprintAreaM2 && s.footprintAreaM2 > 0) {
    return Math.round(s.footprintAreaM2 * 10) / 10;
  }
  if (s.overallLengthM && s.overallWidthM && s.overallLengthM > 0 && s.overallWidthM > 0) {
    return Math.round(s.overallLengthM * s.overallWidthM * 10) / 10;
  }
  const extPerimeter = s.walls
    .filter((w) => w.wallRole === 'external')
    .reduce((sum, w) => sum + Math.max(0, w.lengthM), 0);
  if (extPerimeter > 4) {
    const side = extPerimeter / 4;
    return Math.round(side * side * 0.96 * 10) / 10;
  }
  return 0;
}

export interface ReconciliationResult {
  unifiedTakeoff: UnifiedTakeoffRow[];
  issues: ReconciliationIssue[];
  lastReconciledAt: string;
}

export function reconcileDesignSet(
  sheets: DesignSheet[],
  existingUnified: UnifiedTakeoffRow[] = [],
  preserveUserEdits = true
): ReconciliationResult {
  const issues: ReconciliationIssue[] = [];
  const generatedRows: UnifiedTakeoffRow[] = [];

  const floorPlans = sheets.filter((s) => s.category === 'floor_plan');
  const sectionsAndElevs = sheets.filter(
    (s) => s.category === 'section' || s.category === 'elevation'
  );
  const roofPlans = sheets.filter((s) => s.category === 'roof_plan');
  const structuralSheets = sheets.filter((s) => s.category === 'structural_detail');
  const scheduleSheets = sheets.filter((s) => s.category === 'schedule');

  // ---------------------------------------------------------------------------
  // A. Collect Vertical Heights from Sections & Elevations per Scope
  // ---------------------------------------------------------------------------
  const heightByScope = new Map<
    string,
    Array<{
      sheet: DesignSheet;
      wallHeightM: number;
      slabThicknessM: number | null;
      foundationDepthM: number | null;
      subWallHeightM: number | null;
      roofPitchDeg: number | null;
    }>
  >();

  for (const s of [...sectionsAndElevs, ...structuralSheets]) {
    const h = s.heights;
    const derivedWallH =
      h.clearWallHeightM && h.clearWallHeightM > 0
        ? h.clearWallHeightM
        : h.floorToFloorHeightM && h.floorToFloorHeightM > 0
        ? Math.max(2.0, h.floorToFloorHeightM - (h.slabThicknessM ?? 0.15))
        : 0;
    if (
      derivedWallH > 0 ||
      h.slabThicknessM ||
      h.foundationDepthM ||
      h.substructureWallHeightM ||
      h.roofPitchDeg
    ) {
      const key = normalizeScopeKey(s.scopeTag);
      const list = heightByScope.get(key) || [];
      list.push({
        sheet: s,
        wallHeightM: derivedWallH,
        slabThicknessM: h.slabThicknessM,
        foundationDepthM: h.foundationDepthM,
        subWallHeightM: h.substructureWallHeightM,
        roofPitchDeg: h.roofPitchDeg,
      });
      heightByScope.set(key, list);
    }
  }

  // Detect conflicting wall heights across Sections / Elevations for same scope
  for (const [scopeKey, entries] of heightByScope.entries()) {
    const validWalls = entries.filter((e) => e.wallHeightM > 0);
    if (validWalls.length > 1) {
      const minH = Math.min(...validWalls.map((v) => v.wallHeightM));
      const maxH = Math.max(...validWalls.map((v) => v.wallHeightM));
      if (maxH - minH > 0.12) {
        issues.push({
          id: uid('rec'),
          severity: 'conflict',
          phase: 'walls',
          scopeTag: validWalls[0].sheet.scopeTag,
          title: `Wall height mismatch (${minH.toFixed(2)}m vs ${maxH.toFixed(2)}m)`,
          description: `Multiple section/elevation sheets for "${scopeKey.replace(/_/g, ' ')}" report different wall heights (${validWalls
            .map((v) => `${sheetDisplayName(v.sheet)}: ${v.wallHeightM.toFixed(2)}m`)
            .join(', ')}). Using ${validWalls[0].wallHeightM.toFixed(2)}m from ${sheetDisplayName(validWalls[0].sheet)}.`,
          sourceSheets: validWalls.map((v) => sheetDisplayName(v.sheet)),
          suggestedFix: 'Verify clear wall heights in the Unified Takeoff table.',
        });
      }
    }
  }

  const findSectionHeightForScope = (scopeTag: string) => {
    const scopeKey = normalizeScopeKey(scopeTag);
    const exact = heightByScope.get(scopeKey)?.filter((e) => e.wallHeightM > 0) || [];
    if (exact.length > 0) return exact[0];
    const whole = heightByScope.get('whole_building')?.filter((e) => e.wallHeightM > 0) || [];
    if (whole.length > 0) return whole[0];
    return null;
  };

  // Global foundation depth, substructure height, slab thickness, and roof pitch from sections
  const allHeightEntries = Array.from(heightByScope.values()).flat();
  const sectionFoundDepth =
    allHeightEntries.find((e) => e.foundationDepthM && e.foundationDepthM > 0) ?? null;
  const sectionSubWallH =
    allHeightEntries.find((e) => e.subWallHeightM && e.subWallHeightM > 0) ?? null;
  const sectionSlabThk =
    allHeightEntries.find((e) => e.slabThicknessM && e.slabThicknessM > 0) ?? null;
  const sectionRoofPitch =
    allHeightEntries.find((e) => e.roofPitchDeg && e.roofPitchDeg > 0) ?? null;

  // ---------------------------------------------------------------------------
  // B. Index Door & Window Schedules by Tag (for Floor Plan <-> Schedule pairing)
  // ---------------------------------------------------------------------------
  const scheduleByTag = new Map<
    string,
    {
      sheet: DesignSheet;
      opening: DesignSheet['openings'][number];
    }
  >();

  for (const s of scheduleSheets) {
    for (const op of s.openings) {
      const cleanTag = op.tag.trim().toUpperCase();
      if (cleanTag) {
        scheduleByTag.set(cleanTag, { sheet: s, opening: op });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // C. Walls & Openings per Floor Plan (paired with Sections & Schedules)
  // ---------------------------------------------------------------------------
  const seenPlanOpeningTags = new Set<string>();
  const pairedOpeningTags: string[] = [];
  const missingScheduleTags: string[] = [];

  for (const fp of floorPlans) {
    const secHeightMatch = findSectionHeightForScope(fp.scopeTag);
    const activeWallHeight = secHeightMatch ? secHeightMatch.wallHeightM : fp.wallHeightM || 3.0;

    if (secHeightMatch) {
      issues.push({
        id: uid('rec'),
        severity: 'resolved',
        phase: 'walls',
        scopeTag: fp.scopeTag,
        title: `Wall height synced (${activeWallHeight.toFixed(2)}m) from ${sheetDisplayName(secHeightMatch.sheet)}`,
        description: `Applied clear wall height of ${activeWallHeight.toFixed(2)}m from ${sheetDisplayName(secHeightMatch.sheet)} to ${fp.walls.length} wall run(s) on ${sheetDisplayName(fp)}.`,
        sourceSheets: [sheetDisplayName(fp), sheetDisplayName(secHeightMatch.sheet)],
      });
    } else if (fp.walls.length > 0 && sectionsAndElevs.length === 0) {
      issues.push({
        id: uid('rec'),
        severity: 'missing',
        phase: 'walls',
        scopeTag: fp.scopeTag,
        title: `No Section/Elevation uploaded for ${fp.scopeTag} height`,
        description: `Using default floor wall height (${activeWallHeight.toFixed(2)}m) for ${sheetDisplayName(fp)}. Upload a Section or Elevation sheet or adjust height directly in Unified Takeoff.`,
        sourceSheets: [sheetDisplayName(fp)],
        suggestedFix: 'Upload a Section sheet or edit Wall Height in the table.',
      });
    }

    for (const w of fp.walls) {
      const bt = resolveBlockType(w.blockGuess, w.wallRole);
      const effectiveH = secHeightMatch ? secHeightMatch.wallHeightM : w.heightM || fp.wallHeightM || 3.0;
      const srcSheets = secHeightMatch
        ? [sheetDisplayName(fp), sheetDisplayName(secHeightMatch.sheet)]
        : [sheetDisplayName(fp)];
      const provenanceNote = secHeightMatch
        ? `Length from ${sheetDisplayName(fp)}; Height ${effectiveH.toFixed(2)}m synced from ${sheetDisplayName(secHeightMatch.sheet)}`
        : `Read from ${sheetDisplayName(fp)} (default wall height ${effectiveH.toFixed(2)}m)`;

      generatedRows.push({
        id: `utr-wall-${fp.id}-${w.id}`,
        phase: 'walls',
        subType: 'wall_run',
        scopeTag: fp.scopeTag,
        tag: w.wallRole === 'external' ? 'EXT' : w.wallRole === 'partition' ? 'PART' : 'INT',
        label: w.label,
        roleOrKind: w.wallRole,
        specLabel: formatBlockLabel(bt),
        lengthM: Math.round(w.lengthM * 100) / 100,
        widthM: bt === '9inch_hollow' || bt === '9inch_solid' ? 0.23 : bt === '6inch_hollow' ? 0.15 : 0.125,
        heightOrDepthM: Math.round(effectiveH * 100) / 100,
        areaM2: Math.round(w.lengthM * effectiveH * 100) / 100,
        count: 1,
        sourceSheets: srcSheets,
        provenanceNote,
        status: w.isUnclearOrEstimated ? 'needs_review' : secHeightMatch ? 'reconciled' : 'verified',
        included: true,
        meta: {
          blockType: bt,
        },
      });
    }

    // Reconcile Floor Plan openings against Schedule by Tag
    for (const op of fp.openings) {
      const cleanTag = op.tag.trim().toUpperCase();
      if (cleanTag) seenPlanOpeningTags.add(cleanTag);
      const schedMatch = cleanTag ? scheduleByTag.get(cleanTag) : undefined;

      let widthM = op.widthM;
      let heightM = op.heightM;
      let label = op.label;
      let specLabel = op.frameMaterial || op.rawReadText || 'Standard';
      let status: UnifiedTakeoffRow['status'] = op.isUnclearOrEstimated ? 'needs_review' : 'verified';
      const srcSheets = [sheetDisplayName(fp)];
      let provenanceNote = `Count (${op.count}) & dims from ${sheetDisplayName(fp)}`;

      if (schedMatch) {
        const sop = schedMatch.opening;
        srcSheets.push(sheetDisplayName(schedMatch.sheet));
        const dimDiff =
          Math.abs(sop.widthM - op.widthM) > 0.12 || Math.abs(sop.heightM - op.heightM) > 0.12;
        widthM = sop.widthM;
        heightM = sop.heightM;
        label = sop.label || op.label;
        specLabel = sop.frameMaterial || sop.rawReadText || specLabel;
        status = 'reconciled';
        if (cleanTag && !pairedOpeningTags.includes(cleanTag)) pairedOpeningTags.push(cleanTag);

        provenanceNote = dimDiff
          ? `Count (${op.count}) from ${sheetDisplayName(fp)}; Schedule ${cleanTag} size (${sop.widthM.toFixed(2)}×${sop.heightM.toFixed(2)}m) overrode plan estimate (${op.widthM.toFixed(2)}×${op.heightM.toFixed(2)}m)`
          : `Count (${op.count}) from ${sheetDisplayName(fp)} paired with ${sheetDisplayName(schedMatch.sheet)}`;
      } else if (scheduleSheets.length > 0 && cleanTag) {
        if (!missingScheduleTags.includes(cleanTag)) missingScheduleTags.push(cleanTag);
        if (op.isUnclearOrEstimated) status = 'needs_review';
      }

      generatedRows.push({
        id: `utr-op-${fp.id}-${op.id}`,
        phase: 'openings',
        subType: 'opening',
        scopeTag: fp.scopeTag,
        tag: op.tag || 'OP',
        label,
        roleOrKind: op.kind,
        specLabel,
        lengthM: 0,
        widthM: Math.round(widthM * 100) / 100,
        heightOrDepthM: Math.round(heightM * 100) / 100,
        areaM2: Math.round(widthM * heightM * op.count * 100) / 100,
        count: Math.max(1, Math.round(op.count)),
        sourceSheets: srcSheets,
        provenanceNote,
        status,
        included: true,
        meta: {
          openingKind: op.kind,
        },
      });
    }
  }

  if (pairedOpeningTags.length > 0) {
    issues.push({
      id: uid('rec'),
      severity: 'resolved',
      phase: 'openings',
      scopeTag: 'Whole Building',
      title: `Paired ${pairedOpeningTags.length} opening tag${pairedOpeningTags.length > 1 ? 's' : ''} with Schedule (${pairedOpeningTags.join(', ')})`,
      description: `Floor plan occurrence counts were matched against exact door/window schedule dimensions and frame materials.`,
      sourceSheets: [
        ...floorPlans.map(sheetDisplayName),
        ...scheduleSheets.map(sheetDisplayName),
      ],
    });
  }

  if (missingScheduleTags.length > 0) {
    issues.push({
      id: uid('rec'),
      severity: 'missing',
      phase: 'openings',
      scopeTag: 'Whole Building',
      title: `Opening tags missing from Schedule: ${missingScheduleTags.join(', ')}`,
      description: `Found on Floor Plan(s) without matching entries in the uploaded Schedule sheet. Using dimensions read directly from the floor plan.`,
      sourceSheets: floorPlans.map(sheetDisplayName),
      suggestedFix: 'Verify widths & heights in Unified Takeoff Openings section.',
    });
  }

  // Flag schedule entries not found on any floor plan
  const orphanScheduleOpenings: Array<{ sheet: DesignSheet; opening: DesignSheet['openings'][number] }> = [];
  for (const s of scheduleSheets) {
    for (const op of s.openings) {
      const cleanTag = op.tag.trim().toUpperCase();
      if (cleanTag && !seenPlanOpeningTags.has(cleanTag)) {
        orphanScheduleOpenings.push({ sheet: s, opening: op });
      }
    }
  }

  if (orphanScheduleOpenings.length > 0) {
    issues.push({
      id: uid('rec'),
      severity: floorPlans.length > 0 ? 'conflict' : 'resolved',
      phase: 'openings',
      scopeTag: 'Whole Building',
      title:
        floorPlans.length > 0
          ? `${orphanScheduleOpenings.length} Schedule tag(s) not matched on Floor Plans (${orphanScheduleOpenings.map((o) => o.opening.tag).join(', ')})`
          : `Loaded ${orphanScheduleOpenings.length} openings directly from Schedule`,
      description:
        floorPlans.length > 0
          ? `These tags appear in the Door/Window Schedule but were not detected on the floor plans. Added to Unified Takeoff—uncheck if not needed.`
          : `No Floor Plans extracted yet; using schedule counts directly.`,
      sourceSheets: scheduleSheets.map(sheetDisplayName),
      suggestedFix: 'Check or uncheck unmatched schedule openings before applying to BOQ.',
    });

    for (const item of orphanScheduleOpenings) {
      const op = item.opening;
      generatedRows.push({
        id: `utr-schedop-${item.sheet.id}-${op.id}`,
        phase: 'openings',
        subType: 'opening',
        scopeTag: item.sheet.scopeTag || 'Ground Floor',
        tag: op.tag || 'OP',
        label: op.label,
        roleOrKind: op.kind,
        specLabel: op.frameMaterial || op.rawReadText || 'From Schedule',
        lengthM: 0,
        widthM: Math.round(op.widthM * 100) / 100,
        heightOrDepthM: Math.round(op.heightM * 100) / 100,
        areaM2: Math.round(op.widthM * op.heightM * Math.max(1, op.count) * 100) / 100,
        count: Math.max(1, Math.round(op.count)),
        sourceSheets: [sheetDisplayName(item.sheet)],
        provenanceNote:
          floorPlans.length > 0
            ? `Listed in ${sheetDisplayName(item.sheet)} only (not found on floor plans)`
            : `Read from ${sheetDisplayName(item.sheet)}`,
        status: floorPlans.length > 0 ? 'conflict' : op.isUnclearOrEstimated ? 'needs_review' : 'verified',
        included: true,
        meta: { openingKind: op.kind },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // D. Foundation & Substructure Reconciliation (Floor Plan + Section + Structural)
  // ---------------------------------------------------------------------------
  const groundPlan =
    floorPlans.find((fp) => normalizeScopeKey(fp.scopeTag) === 'ground_floor') || floorPlans[0];

  const structFoundationMembers = structuralSheets.flatMap((s) =>
    s.structuralMembers
      .filter((m) => ['strip_footing', 'pad_footing', 'raft'].includes(m.memberType))
      .map((m) => ({ sheet: s, member: m }))
  );

  // Add explicit Structural Foundation footings / pads / rafts
  let hasExplicitStripDetail = false;
  for (const { sheet: s, member: m } of structFoundationMembers) {
    if (m.memberType === 'strip_footing') hasExplicitStripDetail = true;
    const depthM =
      sectionFoundDepth?.foundationDepthM && m.memberType === 'pad_footing'
        ? Math.max(m.depthOrThicknessM, sectionFoundDepth.foundationDepthM)
        : m.depthOrThicknessM;
    const srcSheets = [sheetDisplayName(s)];
    let provenanceNote = `Read from ${sheetDisplayName(s)}`;
    if (sectionFoundDepth && sectionFoundDepth.sheet.id !== s.id) {
      srcSheets.push(sheetDisplayName(sectionFoundDepth.sheet));
      provenanceNote += `; Foundation depth cross-checked with ${sheetDisplayName(sectionFoundDepth.sheet)}`;
    }

    // If strip footing from detail gives cross-section width/depth and groundPlan gives perimeter length:
    const effectiveLength =
      m.memberType === 'strip_footing' && m.lengthM <= 3 && groundPlan
        ? groundPlan.walls.reduce((sum, w) => sum + w.lengthM, 0) || m.lengthM
        : m.lengthM;

    if (m.memberType === 'strip_footing' && m.lengthM <= 3 && groundPlan) {
      srcSheets.push(sheetDisplayName(groundPlan));
      provenanceNote = `Cross-section (${m.widthM.toFixed(2)}×${m.depthOrThicknessM.toFixed(2)}m) from ${sheetDisplayName(s)} × wall run (${effectiveLength.toFixed(1)}m) from ${sheetDisplayName(groundPlan)}`;
    }

    generatedRows.push({
      id: `utr-fdn-${s.id}-${m.id}`,
      phase: 'foundation',
      subType:
        m.memberType === 'pad_footing'
          ? 'pad_footing'
          : m.memberType === 'raft'
          ? 'raft_slab'
          : 'strip_footing',
      scopeTag: 'Substructure',
      tag: m.tag || (m.memberType === 'pad_footing' ? 'P1' : 'STR'),
      label: m.label,
      roleOrKind: m.memberType,
      specLabel: `${m.rebarSummary || 'Standard'} · ${m.concreteMixLabel || '1:2:4'}`,
      lengthM: Math.round(effectiveLength * 100) / 100,
      widthM: Math.round(m.widthM * 100) / 100,
      heightOrDepthM: Math.round(depthM * 100) / 100,
      areaM2:
        m.memberType === 'raft'
          ? Math.round(effectiveLength * m.widthM * 10) / 10
          : 0,
      count: Math.max(1, m.count),
      sourceSheets: srcSheets,
      provenanceNote,
      status: m.isUnclearOrEstimated ? 'needs_review' : srcSheets.length > 1 ? 'reconciled' : 'verified',
      included: true,
      meta: {
        structuralMemberType: m.memberType,
        mainBarSize: m.mainBarSize,
        barsCount: m.barsCount,
        stirrupBarSize: m.stirrupBarSize,
        stirrupSpacingMm: m.stirrupSpacingMm,
        rebarSummary: m.rebarSummary,
        concreteMixLabel: m.concreteMixLabel,
      },
    });
  }

  // Synthesize strip trenches, substructure blockwork, and oversite footprint from Ground Floor Plan + Section
  if (groundPlan) {
    const extLen = groundPlan.walls
      .filter((w) => w.wallRole === 'external')
      .reduce((s, w) => s + Math.max(0, w.lengthM), 0);
    const intLen = groundPlan.walls
      .filter((w) => w.wallRole !== 'external')
      .reduce((s, w) => s + Math.max(0, w.lengthM), 0);
    const totalWallLen = extLen + intLen;
    const foundDepth = sectionFoundDepth?.foundationDepthM || 0.9;
    const subWallH = sectionSubWallH?.subWallHeightM || 0.9;
    const footprintM2 = estimateFootprintFromSheet(groundPlan);

    if (!hasExplicitStripDetail && extLen > 0) {
      const srcSheets = sectionFoundDepth
        ? [sheetDisplayName(groundPlan), sheetDisplayName(sectionFoundDepth.sheet)]
        : [sheetDisplayName(groundPlan)];
      generatedRows.push({
        id: `utr-fdn-strip-ext-${groundPlan.id}`,
        phase: 'foundation',
        subType: 'strip_footing',
        scopeTag: 'Substructure',
        tag: 'STR-EXT',
        label: `External Perimeter Strip Trench (${groundPlan.scopeTag})`,
        roleOrKind: 'strip_footing',
        specLabel: '675mm W · 1:2:4 Footing',
        lengthM: Math.round(extLen * 100) / 100,
        widthM: 0.68,
        heightOrDepthM: Math.round(foundDepth * 100) / 100,
        areaM2: 0,
        count: 1,
        sourceSheets: srcSheets,
        provenanceNote: sectionFoundDepth
          ? `Perimeter length from ${sheetDisplayName(groundPlan)}; Excavation depth ${foundDepth.toFixed(2)}m from ${sheetDisplayName(sectionFoundDepth.sheet)}`
          : `Derived from external walls in ${sheetDisplayName(groundPlan)}`,
        status: sectionFoundDepth ? 'reconciled' : 'verified',
        included: true,
      });
    }

    if (!hasExplicitStripDetail && intLen > 0) {
      generatedRows.push({
        id: `utr-fdn-strip-int-${groundPlan.id}`,
        phase: 'foundation',
        subType: 'strip_footing',
        scopeTag: 'Substructure',
        tag: 'STR-INT',
        label: `Internal Wall Strip Trench (${groundPlan.scopeTag})`,
        roleOrKind: 'strip_footing',
        specLabel: '450mm W · 1:2:4 Footing',
        lengthM: Math.round(intLen * 100) / 100,
        widthM: 0.45,
        heightOrDepthM: Math.round(foundDepth * 100) / 100,
        areaM2: 0,
        count: 1,
        sourceSheets: [sheetDisplayName(groundPlan)],
        provenanceNote: `Derived from internal walls in ${sheetDisplayName(groundPlan)}`,
        status: 'verified',
        included: true,
      });
    }

    if (totalWallLen > 0) {
      const srcSheets = sectionSubWallH
        ? [sheetDisplayName(groundPlan), sheetDisplayName(sectionSubWallH.sheet)]
        : [sheetDisplayName(groundPlan)];
      generatedRows.push({
        id: `utr-fdn-subwall-${groundPlan.id}`,
        phase: 'foundation',
        subType: 'substructure_wall',
        scopeTag: 'Substructure',
        tag: 'SUB-W',
        label: `Substructure Foundation Blockwork (${groundPlan.scopeTag})`,
        roleOrKind: 'substructure_wall',
        specLabel: `9" Solid (~${Math.max(2, Math.round(subWallH / 0.225))} courses)`,
        lengthM: Math.round(totalWallLen * 100) / 100,
        widthM: 0.23,
        heightOrDepthM: Math.round(subWallH * 100) / 100,
        areaM2: Math.round(totalWallLen * subWallH * 10) / 10,
        count: 1,
        sourceSheets: srcSheets,
        provenanceNote: sectionSubWallH
          ? `Wall length from ${sheetDisplayName(groundPlan)}; Plinth height ${subWallH.toFixed(2)}m from ${sheetDisplayName(sectionSubWallH.sheet)}`
          : `Derived from ${sheetDisplayName(groundPlan)} wall run`,
        status: sectionSubWallH ? 'reconciled' : 'verified',
        included: true,
      });
    }

    if (footprintM2 > 0) {
      const slabThk = sectionSlabThk?.slabThicknessM || 0.15;
      generatedRows.push({
        id: `utr-fdn-oversite-${groundPlan.id}`,
        phase: 'foundation',
        subType: 'floor_footprint',
        scopeTag: 'Substructure',
        tag: 'GF-SLAB',
        label: `Ground Oversite Concrete, Hardcore & DPM`,
        roleOrKind: 'floor_footprint',
        specLabel: `${Math.round(slabThk * 1000)}mm Oversite · 1:2:4`,
        lengthM: groundPlan.overallLengthM || 0,
        widthM: groundPlan.overallWidthM || 0,
        heightOrDepthM: Math.round(slabThk * 1000) / 1000,
        areaM2: footprintM2,
        count: 1,
        sourceSheets: sectionSlabThk
          ? [sheetDisplayName(groundPlan), sheetDisplayName(sectionSlabThk.sheet)]
          : [sheetDisplayName(groundPlan)],
        provenanceNote: sectionSlabThk
          ? `Footprint from ${sheetDisplayName(groundPlan)}; Slab thickness from ${sheetDisplayName(sectionSlabThk.sheet)}`
          : `Footprint area from ${sheetDisplayName(groundPlan)}`,
        status: sectionSlabThk ? 'reconciled' : 'verified',
        included: true,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // E. Structural Frame (Columns, Beams, Suspended Slabs)
  // ---------------------------------------------------------------------------
  const structFrameMembers = structuralSheets.flatMap((s) =>
    s.structuralMembers
      .filter((m) => ['column', 'beam', 'slab'].includes(m.memberType))
      .map((m) => ({ sheet: s, member: m }))
  );

  let hasExplicitSuspendedSlab = false;
  for (const { sheet: s, member: m } of structFrameMembers) {
    if (m.memberType === 'slab') hasExplicitSuspendedSlab = true;

    // Cross-check section slab thickness vs structural slab thickness
    if (
      m.memberType === 'slab' &&
      sectionSlabThk?.slabThicknessM &&
      Math.abs(sectionSlabThk.slabThicknessM - m.depthOrThicknessM) > 0.025
    ) {
      issues.push({
        id: uid('rec'),
        severity: 'conflict',
        phase: 'frame',
        scopeTag: m.scopeTag || s.scopeTag,
        title: `Suspended slab thickness conflict (${Math.round(sectionSlabThk.slabThicknessM * 1000)}mm vs ${Math.round(m.depthOrThicknessM * 1000)}mm)`,
        description: `${sheetDisplayName(sectionSlabThk.sheet)} indicates ${Math.round(sectionSlabThk.slabThicknessM * 1000)}mm slab, while ${sheetDisplayName(s)} details ${Math.round(m.depthOrThicknessM * 1000)}mm. Keeping Structural Detail thickness (${Math.round(m.depthOrThicknessM * 1000)}mm).`,
        sourceSheets: [sheetDisplayName(s), sheetDisplayName(sectionSlabThk.sheet)],
        suggestedFix: 'Confirm slab thickness in Frame & Slab rows below.',
      });
    }

    const secH = findSectionHeightForScope(m.scopeTag || s.scopeTag);
    const colHeight =
      m.memberType === 'column' && secH?.wallHeightM && m.isUnclearOrEstimated
        ? secH.wallHeightM
        : m.depthOrThicknessM;

    generatedRows.push({
      id: `utr-frame-${s.id}-${m.id}`,
      phase: 'frame',
      subType:
        m.memberType === 'column'
          ? 'column'
          : m.memberType === 'beam'
          ? 'beam'
          : 'suspended_slab',
      scopeTag: m.scopeTag || s.scopeTag,
      tag: m.tag || (m.memberType === 'column' ? 'C1' : m.memberType === 'beam' ? 'B1' : 'S1'),
      label: m.label,
      roleOrKind: m.memberType,
      specLabel: `${m.rebarSummary || `${m.barsCount}${m.mainBarSize}+${m.stirrupBarSize}@${m.stirrupSpacingMm}`} · ${m.concreteMixLabel || '1:2:4'}`,
      lengthM: Math.round(m.lengthM * 100) / 100,
      widthM: Math.round(m.widthM * 100) / 100,
      heightOrDepthM: Math.round(colHeight * 1000) / 1000,
      areaM2:
        m.memberType === 'slab'
          ? Math.round(m.lengthM * m.widthM * 10) / 10
          : 0,
      count: Math.max(1, m.count),
      sourceSheets: [sheetDisplayName(s)],
      provenanceNote: `Extracted from ${sheetDisplayName(s)}`,
      status: m.isUnclearOrEstimated ? 'needs_review' : 'verified',
      included: true,
      meta: {
        structuralMemberType: m.memberType,
        mainBarSize: m.mainBarSize,
        barsCount: m.barsCount,
        stirrupBarSize: m.stirrupBarSize,
        stirrupSpacingMm: m.stirrupSpacingMm,
        rebarSummary: m.rebarSummary,
        concreteMixLabel: m.concreteMixLabel,
      },
    });
  }

  // Synthesize upper-floor suspended slab panels from upper floor plans if no explicit structural slab detail overrides them
  if (!hasExplicitSuspendedSlab && floorPlans.length > 1) {
    for (const up of floorPlans.slice(1)) {
      const area = estimateFootprintFromSheet(up);
      if (area > 0) {
        const thk = sectionSlabThk?.slabThicknessM || 0.15;
        const srcSheets = sectionSlabThk
          ? [sheetDisplayName(up), sheetDisplayName(sectionSlabThk.sheet)]
          : [sheetDisplayName(up)];
        generatedRows.push({
          id: `utr-frame-slab-${up.id}`,
          phase: 'frame',
          subType: 'suspended_slab',
          scopeTag: up.scopeTag,
          tag: `SLAB-${up.sheetCode || 'UP'}`,
          label: `${up.scopeTag} Suspended RC Decking Slab`,
          roleOrKind: 'slab',
          specLabel: `${Math.round(thk * 1000)}mm · Y12@150 · 1:2:4`,
          lengthM: up.overallLengthM || 0,
          widthM: up.overallWidthM || 0,
          heightOrDepthM: Math.round(thk * 1000) / 1000,
          areaM2: area,
          count: 1,
          sourceSheets: srcSheets,
          provenanceNote: sectionSlabThk
            ? `Decking area from ${sheetDisplayName(up)}; Thickness ${Math.round(thk * 1000)}mm from ${sheetDisplayName(sectionSlabThk.sheet)}`
            : `Footprint area from upper floor plan ${sheetDisplayName(up)}`,
          status: sectionSlabThk ? 'reconciled' : 'verified',
          included: true,
          meta: {
            structuralMemberType: 'slab',
            mainBarSize: 'Y12',
            stirrupSpacingMm: 150,
          },
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // F. Roof Geometry Reconciliation (Roof Plan + Section/Elevation Pitch)
  // ---------------------------------------------------------------------------
  let addedRoofWing = false;
  for (const rp of roofPlans) {
    if (rp.roofWings.length > 0) {
      for (const rw of rp.roofWings) {
        addedRoofWing = true;
        const pitchDeg =
          rw.pitchDegrees && rw.pitchDegrees > 0
            ? rw.pitchDegrees
            : sectionRoofPitch?.roofPitchDeg || 25;

        if (
          rw.pitchDegrees &&
          sectionRoofPitch?.roofPitchDeg &&
          Math.abs(rw.pitchDegrees - sectionRoofPitch.roofPitchDeg) > 3
        ) {
          issues.push({
            id: uid('rec'),
            severity: 'conflict',
            phase: 'roof',
            scopeTag: 'Roof',
            title: `Roof pitch conflict on "${rw.label}" (${rw.pitchDegrees}° vs ${sectionRoofPitch.roofPitchDeg}°)`,
            description: `${sheetDisplayName(rp)} notes ${rw.pitchDegrees}° pitch while ${sheetDisplayName(sectionRoofPitch.sheet)} shows ${sectionRoofPitch.roofPitchDeg}°. Verify pitch in Roof Takeoff row.`,
            sourceSheets: [sheetDisplayName(rp), sheetDisplayName(sectionRoofPitch.sheet)],
          });
        }

        const usedSectionPitch = !rw.pitchDegrees && Boolean(sectionRoofPitch?.roofPitchDeg);
        const srcSheets = usedSectionPitch && sectionRoofPitch
          ? [sheetDisplayName(rp), sheetDisplayName(sectionRoofPitch.sheet)]
          : [sheetDisplayName(rp)];

        generatedRows.push({
          id: `utr-roof-${rp.id}-${rw.id}`,
          phase: 'roof',
          subType: 'roof_wing',
          scopeTag: 'Roof',
          tag: 'ROOF',
          label: rw.label,
          roleOrKind: rw.roofShape,
          specLabel: `${rw.roofShape.replace('_', ' ').toUpperCase()} · ${pitchDeg}° · O/H ${rw.overhangM.toFixed(2)}m`,
          lengthM: Math.round(rw.lengthM * 100) / 100,
          widthM: Math.round(rw.spanM * 100) / 100,
          heightOrDepthM: pitchDeg,
          areaM2: Math.round(rw.lengthM * rw.spanM * 10) / 10,
          count: 1,
          sourceSheets: srcSheets,
          provenanceNote: usedSectionPitch && sectionRoofPitch
            ? `Span & length from ${sheetDisplayName(rp)}; Pitch (${pitchDeg}°) synced from ${sheetDisplayName(sectionRoofPitch.sheet)}`
            : `Extracted from ${sheetDisplayName(rp)}`,
          status: rw.isUnclearOrEstimated ? 'needs_review' : usedSectionPitch ? 'reconciled' : 'verified',
          included: true,
          meta: {
            roofShape: rw.roofShape as RoofShape,
            roofOverhangM: rw.overhangM,
            roofPitchDeg: pitchDeg,
            roofSheetType: (rw.sheetTypeGuess || 'longspan_alu') as RoofSheetType,
          },
        });
      }
    } else if ((rp.overallLengthM && rp.overallWidthM) || rp.footprintAreaM2) {
      addedRoofWing = true;
      const spanM = rp.overallLengthM && rp.overallWidthM ? Math.min(rp.overallLengthM, rp.overallWidthM) : Math.round(Math.sqrt((rp.footprintAreaM2 || 120) * 0.8) * 10) / 10;
      const lenM = rp.overallLengthM && rp.overallWidthM ? Math.max(rp.overallLengthM, rp.overallWidthM) : Math.round(((rp.footprintAreaM2 || 120) / Math.max(1, spanM)) * 10) / 10;
      const pitchDeg = sectionRoofPitch?.roofPitchDeg || 25;
      generatedRows.push({
        id: `utr-roof-fp-${rp.id}`,
        phase: 'roof',
        subType: 'roof_wing',
        scopeTag: 'Roof',
        tag: 'ROOF',
        label: rp.title || 'Main Roof Structure',
        roleOrKind: 'hip',
        specLabel: `HIP · ${pitchDeg}° · O/H 0.60m`,
        lengthM: Math.round(lenM * 100) / 100,
        widthM: Math.round(spanM * 100) / 100,
        heightOrDepthM: pitchDeg,
        areaM2: Math.round(lenM * spanM * 10) / 10,
        count: 1,
        sourceSheets: sectionRoofPitch
          ? [sheetDisplayName(rp), sheetDisplayName(sectionRoofPitch.sheet)]
          : [sheetDisplayName(rp)],
        provenanceNote: `Footprint from ${sheetDisplayName(rp)}${sectionRoofPitch ? `; Pitch from ${sheetDisplayName(sectionRoofPitch.sheet)}` : ''}`,
        status: sectionRoofPitch ? 'reconciled' : 'verified',
        included: true,
        meta: {
          roofShape: 'hip',
          roofOverhangM: 0.6,
          roofPitchDeg: pitchDeg,
          roofSheetType: 'longspan_alu',
        },
      });
    }
  }

  // Fallback roof wing from Ground Floor footprint if no Roof Plan uploaded
  if (!addedRoofWing && groundPlan) {
    const fpArea = estimateFootprintFromSheet(groundPlan);
    if (fpArea > 0) {
      const spanM =
        groundPlan.overallLengthM && groundPlan.overallWidthM
          ? Math.min(groundPlan.overallLengthM, groundPlan.overallWidthM)
          : Math.round(Math.sqrt(fpArea * 0.8) * 10) / 10;
      const lenM =
        groundPlan.overallLengthM && groundPlan.overallWidthM
          ? Math.max(groundPlan.overallLengthM, groundPlan.overallWidthM)
          : Math.round((fpArea / Math.max(1, spanM)) * 10) / 10;
      const pitchDeg = sectionRoofPitch?.roofPitchDeg || 25;
      generatedRows.push({
        id: `utr-roof-est-${groundPlan.id}`,
        phase: 'roof',
        subType: 'roof_wing',
        scopeTag: 'Roof',
        tag: 'ROOF-EST',
        label: `Main Roof (Inferred from ${groundPlan.scopeTag})`,
        roleOrKind: 'hip',
        specLabel: `HIP · ${pitchDeg}° · Est. from footprint`,
        lengthM: lenM,
        widthM: spanM,
        heightOrDepthM: pitchDeg,
        areaM2: Math.round(lenM * spanM * 10) / 10,
        count: 1,
        sourceSheets: sectionRoofPitch
          ? [sheetDisplayName(groundPlan), sheetDisplayName(sectionRoofPitch.sheet)]
          : [sheetDisplayName(groundPlan)],
        provenanceNote: `Estimated from ${sheetDisplayName(groundPlan)} footprint (no Roof Plan uploaded)`,
        status: 'needs_review',
        included: true,
        meta: {
          roofShape: 'hip',
          roofOverhangM: 0.6,
          roofPitchDeg: pitchDeg,
          roofSheetType: 'longspan_alu',
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // G. Finishes Reconciliation (Finishes Schedule + Floor Plan Areas)
  // ---------------------------------------------------------------------------
  const allFinishes = sheets.flatMap((s) =>
    s.finishesSpecs.map((fs) => ({ sheet: s, spec: fs }))
  );
  const totalExtractedFloorArea = floorPlans.reduce(
    (sum, fp) => sum + estimateFootprintFromSheet(fp),
    0
  );

  let hasExplicitFloorTile = false;
  let hasExplicitCeiling = false;

  for (const { sheet: s, spec: fs } of allFinishes) {
    if (fs.finishTarget === 'floor_tile') hasExplicitFloorTile = true;
    if (fs.finishTarget === 'ceiling') hasExplicitCeiling = true;
    const inferredArea =
      fs.areaM2 && fs.areaM2 > 0
        ? fs.areaM2
        : totalExtractedFloorArea > 0 &&
          (fs.finishTarget === 'floor_tile' || fs.finishTarget === 'ceiling')
        ? Math.round(totalExtractedFloorArea * 0.85 * 10) / 10
        : 0;

    const pairedWithFloor = !fs.areaM2 && inferredArea > 0 && floorPlans.length > 0;
    const srcSheets = pairedWithFloor
      ? [sheetDisplayName(s), ...floorPlans.map(sheetDisplayName)]
      : [sheetDisplayName(s)];

    generatedRows.push({
      id: `utr-fin-${s.id}-${fs.id}`,
      phase: 'finishes',
      subType: 'finish_zone',
      scopeTag: fs.areaScopeTag || s.scopeTag,
      tag: fs.finishTarget.toUpperCase().replace('_', '-'),
      label: fs.label,
      roleOrKind: fs.finishTarget,
      specLabel: fs.specSummary || 'Standard Spec',
      lengthM: 0,
      widthM: 0,
      heightOrDepthM: 0,
      areaM2: inferredArea,
      count: 1,
      sourceSheets: srcSheets,
      provenanceNote: pairedWithFloor
        ? `Spec from ${sheetDisplayName(s)}; Area (~85% of floor plans) paired automatically`
        : `Read from ${sheetDisplayName(s)}`,
      status: fs.isUnclearOrEstimated ? 'needs_review' : pairedWithFloor ? 'reconciled' : 'verified',
      included: true,
      meta: {
        finishTarget: fs.finishTarget,
      },
    });
  }

  if (totalExtractedFloorArea > 0) {
    const netHabitableM2 = Math.round(totalExtractedFloorArea * 0.85 * 10) / 10;
    if (!hasExplicitFloorTile) {
      generatedRows.push({
        id: 'utr-fin-auto-floortile',
        phase: 'finishes',
        subType: 'finish_zone',
        scopeTag: 'All Floors',
        tag: 'FLOOR-TILE',
        label: `Habitable Floor Tiling (~85% of ${totalExtractedFloorArea.toFixed(0)} m²)`,
        roleOrKind: 'floor_tile',
        specLabel: '600×600 Porcelain + Screed',
        lengthM: 0,
        widthM: 0,
        heightOrDepthM: 0,
        areaM2: netHabitableM2,
        count: 1,
        sourceSheets: floorPlans.map(sheetDisplayName),
        provenanceNote: `Derived from ${floorPlans.length} floor plan footprint(s)`,
        status: 'verified',
        included: true,
        meta: { finishTarget: 'floor_tile' },
      });
    }
    if (!hasExplicitCeiling) {
      generatedRows.push({
        id: 'utr-fin-auto-ceiling',
        phase: 'finishes',
        subType: 'finish_zone',
        scopeTag: 'All Floors',
        tag: 'CEILING',
        label: `Main POP Ceiling Finish`,
        roleOrKind: 'ceiling',
        specLabel: 'Cast POP + Fibre',
        lengthM: 0,
        widthM: 0,
        heightOrDepthM: 0,
        areaM2: netHabitableM2,
        count: 1,
        sourceSheets: floorPlans.map(sheetDisplayName),
        provenanceNote: `Derived from ${floorPlans.length} floor plan footprint(s)`,
        status: 'verified',
        included: true,
        meta: { finishTarget: 'ceiling' },
      });
    }
  }

  // Merge user-edited rows if preserveUserEdits is enabled
  let finalRows = generatedRows;
  if (preserveUserEdits && existingUnified.length > 0) {
    const editedMap = new Map(
      existingUnified.filter((r) => r.isUserEdited).map((r) => [r.id, r])
    );
    const customUserRows = existingUnified.filter(
      (r) => r.isUserEdited && !generatedRows.some((g) => g.id === r.id)
    );
    finalRows = [
      ...generatedRows.map((g) => editedMap.get(g.id) ?? g),
      ...customUserRows,
    ];
  }

  return {
    unifiedTakeoff: finalRows,
    issues,
    lastReconciledAt: new Date().toISOString(),
  };
}
