import type {
  AppState,
  BBSRow,
  BlockSize,
  ConcreteMixRatio,
  ConsolidatedMaterialRow,
  CustomMiscItem,
  CustomPhase,
  EngineeringStandards,
  EstimablePhaseId,
  FrameScheduleSummary,
  LaborTradeKey,
  LineItemOverride,
  MasterBOQ,
  MaterialKey,
  MaterialLineItem,
  PhaseEstimate,
  PriceBook,
  RebarDiameter,
  RoofMemberSize,
  RoofWing,
  SubstructureStepBreakdown,
  TradeLaborRow,
  WallBlockType,
  WallSegmentRow,
} from '../types/estimation';

export const REBAR_UNIT_WEIGHT_KG_PER_M: Record<RebarDiameter, number> = {
  Y8: 0.395,
  Y10: 0.617,
  Y12: 0.888,
  Y16: 1.58,
  Y20: 2.466,
};

export function isFramePhaseVisible(setup: AppState['setup']): boolean {
  return (
    setup.buildingType === 'multi_story' ||
    setup.floors > 1 ||
    setup.structuralSystem === 'rc_frame'
  );
}

export function calculateFoundationFootprintM2(state: AppState): number {
  const slabArea = state.foundation.floorSlabs.reduce((sum, row) => sum + Math.max(0, row.areaM2), 0);
  const raftArea = state.foundation.raftSlabs.reduce((sum, row) => sum + Math.max(0, row.areaM2), 0);
  return slabArea + raftArea;
}

export function getEffectiveSharpSandRate(pb: PriceBook): number {
  if (pb.sharpSandMode === 'trip') {
    const cap = Math.max(0.5, pb.sharpSandTripM3 || 6);
    return pb.sharpSandPerTrip / cap;
  }
  return pb.sharpSandPerM3;
}

export function getEffectivePlasterSandRate(pb: PriceBook): number {
  if (pb.plasterSandMode === 'trip') {
    const cap = Math.max(0.5, pb.plasterSandTripM3 || 6);
    return pb.plasterSandPerTrip / cap;
  }
  return pb.plasterSandPerM3;
}

export function getEffectiveGraniteRate(pb: PriceBook): number {
  if (pb.graniteMode === 'trip') {
    const cap = Math.max(0.5, pb.graniteTripM3 || 6);
    return pb.granitePerTrip / cap;
  }
  return pb.granitePerM3;
}

export function getEffectiveRoofSheetRate(pb: PriceBook): number {
  if (pb.roofSheetMode === 'sheet') {
    const cov = Math.max(0.5, pb.roofSheetCoverageM2 || 1.8);
    return pb.roofSheetPerSheet / cov;
  }
  return pb.roofSheetPerM2;
}

export function getBlocksPerM2(standards: EngineeringStandards): number {
  if (!standards.autoCalcBlocksPerM2) {
    return Math.max(1, standards.customBlocksPerM2 || 10);
  }
  const effLenM =
    (Math.max(100, standards.blockLengthMm) + Math.max(0, standards.mortarJointMm)) / 1000;
  const effHeightM =
    (Math.max(50, standards.blockHeightMm) + Math.max(0, standards.mortarJointMm)) / 1000;
  return 1 / (effLenM * effHeightM);
}

export function getBlocksPerCementBag(size: BlockSize, standards: EngineeringStandards): number {
  if (size === '9inch') return Math.max(10, standards.blocksPerBag9Inch || 45);
  if (size === '6inch') return Math.max(10, standards.blocksPerBag6Inch || 55);
  return Math.max(10, standards.blocksPerBag5Inch || 65);
}

export function getMixRatio(standards: EngineeringStandards, mixId: string): ConcreteMixRatio {
  return (
    standards.mixRatios.find((m) => m.id === mixId) ??
    standards.mixRatios[1] ??
    standards.mixRatios[0] ?? {
      id: 'mix-1-2-4',
      label: '1:2:4',
      cementPart: 1,
      sandPart: 2,
      granitePart: 4,
    }
  );
}

function getCementBagVolumeM3(standards: EngineeringStandards): number {
  const density = Math.max(800, standards.cementDensityKgPerM3 || 1440);
  const bagWeight = Math.max(10, standards.cementBagWeightKg || 50);
  return bagWeight / density;
}

interface ConcreteBreakdown {
  cementBags: number;
  sandM3: number;
  graniteM3: number;
}

function calcConcreteMaterials(
  volumeM3: number,
  mixId: string,
  standards: EngineeringStandards
): ConcreteBreakdown {
  if (volumeM3 <= 0) return { cementBags: 0, sandM3: 0, graniteM3: 0 };
  const mix = getMixRatio(standards, mixId);
  const bulking = Math.max(1, standards.concreteDryBulkingFactor || 1.54);
  const dryVol = volumeM3 * bulking;
  const cPart = Math.max(0.1, mix.cementPart);
  const sPart = Math.max(0, mix.sandPart);
  const gPart = Math.max(0, mix.granitePart);
  const sum = cPart + sPart + gPart;
  const cementVol = (dryVol * cPart) / sum;
  const cementBags = cementVol / getCementBagVolumeM3(standards);
  const sandM3 = (dryVol * sPart) / sum;
  const graniteM3 = (dryVol * gPart) / sum;
  return { cementBags, sandM3, graniteM3 };
}

function calcMortarMaterials(
  wetVolumeM3: number,
  cementRatio: number,
  sandRatio: number,
  standards: EngineeringStandards
) {
  if (wetVolumeM3 <= 0) return { cementBags: 0, sandM3: 0 };
  const bulking = Math.max(1, standards.mortarDryBulkingFactor || 1.33);
  const dryVol = wetVolumeM3 * bulking;
  const sum = Math.max(0.1, cementRatio + sandRatio);
  const cementBags = (dryVol * cementRatio) / sum / getCementBagVolumeM3(standards);
  const sandM3 = (dryVol * sandRatio) / sum;
  return { cementBags, sandM3 };
}

function makeItem(
  id: string,
  key: MaterialKey,
  phaseId: EstimablePhaseId,
  name: string,
  category: MaterialLineItem['category'],
  baseQty: number,
  unit: string,
  unitRate: number,
  wastagePct: number,
  overrides: Record<string, LineItemOverride>,
  discrete = true,
  note?: string
): MaterialLineItem {
  const safeBase = Math.max(0, baseQty);
  const rawWastage = safeBase * (Math.max(0, wastagePct) / 100);
  const rawTotal = safeBase + rawWastage;
  const formulaQuantity = discrete ? Math.ceil(rawTotal) : Math.round(rawTotal * 100) / 100;
  const formulaUnitRate = Math.max(0, unitRate);

  const override = overrides[id];
  const isQuantityOverridden =
    override !== undefined && override.quantity !== undefined && Number.isFinite(override.quantity);
  const isRateOverridden =
    override !== undefined && override.unitRate !== undefined && Number.isFinite(override.unitRate);

  const totalQuantity = isQuantityOverridden ? Math.max(0, override.quantity!) : formulaQuantity;
  const finalRate = isRateOverridden ? Math.max(0, override.unitRate!) : formulaUnitRate;

  const baseQuantity = discrete ? Math.ceil(safeBase) : Math.round(safeBase * 100) / 100;
  const wastageQuantity = discrete
    ? Math.max(0, formulaQuantity - baseQuantity)
    : Math.round(rawWastage * 100) / 100;
  const totalCost = totalQuantity * finalRate;

  return {
    id,
    key,
    phaseId,
    name,
    category,
    baseQuantity,
    wastageQuantity,
    formulaQuantity,
    formulaUnitRate,
    totalQuantity,
    unit,
    unitRate: finalRate,
    totalCost,
    isQuantityOverridden,
    isRateOverridden,
    note,
  };
}

function appendMiscItems(
  items: MaterialLineItem[],
  miscItems: CustomMiscItem[],
  phaseId: EstimablePhaseId,
  overrides: Record<string, LineItemOverride>
) {
  for (const misc of miscItems) {
    items.push(
      makeItem(
        `misc-${phaseId}-${misc.id}`,
        'custom_misc',
        phaseId,
        misc.label || 'Custom Item',
        misc.category,
        misc.quantity,
        misc.unit || 'units',
        misc.unitRate,
        0,
        overrides,
        false,
        misc.note || 'Custom line item'
      )
    );
  }
}

function getRebarPriceBookRate(diameter: RebarDiameter, pb: PriceBook): number {
  if (diameter === 'Y20') return pb.ironY20;
  if (diameter === 'Y16') return pb.ironY16;
  if (diameter === 'Y12') return pb.ironY12;
  if (diameter === 'Y10') return pb.ironY10;
  return pb.ironY8;
}

function getRebarMaterialKey(diameter: RebarDiameter): MaterialKey {
  if (diameter === 'Y20') return 'iron_y20';
  if (diameter === 'Y16') return 'iron_y16';
  if (diameter === 'Y12') return 'iron_y12';
  if (diameter === 'Y10') return 'iron_y10';
  return 'iron_y8';
}

// =====================================================================
// TAB 2: SUBSTRUCTURE (MULTI-SECTION 6-STEP ENGINE)
// =====================================================================
export function calculateSubstructureBreakdown(state: AppState): {
  steps: SubstructureStepBreakdown;
  cementBags: number;
  mortarCementBags: number;
  sharpSandM3: number;
  mortarSandM3: number;
  graniteM3: number;
  blocks9: number;
  blocks6: number;
  blocks5: number;
  rebarMeters: Record<RebarDiameter, number>;
} {
  const { foundation: f, standards } = state;
  const blocksPerM2 = getBlocksPerM2(standards);
  const courseHeightM = (Math.max(100, standards.blockHeightMm) + Math.max(0, standards.mortarJointMm)) / 1000;
  const lapFactor = 1 + Math.max(0, standards.rebarLapHookPercent) / 100;
  const jointFactor = Math.max(0.4, (standards.mortarJointMm || 15) / 15);

  // Step 1: Site Clearance & Topsoil Stripping
  let clearedAreaM2 = 0;
  let topsoilVolM3 = 0;
  for (const clr of f.siteClearances) {
    const area = Math.max(0, clr.areaM2);
    clearedAreaM2 += area;
    topsoilVolM3 += area * Math.max(0, clr.stripDepthM);
  }

  let trenchPitExcVolM3 = 0;
  let blindingVolM3 = 0;
  let footingConcreteVolM3 = 0;
  let oversiteConcreteVolM3 = 0;
  let buriedSubBlockVolM3 = 0;

  let cementBags = 0;
  let mortarCementBags = 0;
  let sharpSandM3 = 0;
  let mortarSandM3 = 0;
  let graniteM3 = 0;

  let blocks9 = 0;
  let blocks6 = 0;
  let blocks5 = 0;

  let subWallAreaM2 = 0;
  let hardcoreVolM3 = 0;
  let antiTermiteLiters = 0;
  let dpmAreaM2 = 0;
  let brcMeshAreaM2 = 0;

  const rebarMeters: Record<RebarDiameter, number> = {
    Y8: 0,
    Y10: 0,
    Y12: 0,
    Y16: 0,
    Y20: 0,
  };

  // Strip Trenches
  for (const strip of f.stripTrenches) {
    const len = Math.max(0, strip.lengthM) * Math.max(0, strip.count);
    const w = Math.max(0, strip.widthM);
    const d = Math.max(0, strip.depthM);
    trenchPitExcVolM3 += len * w * d;

    const bVol = len * w * Math.max(0, strip.blindingThicknessM);
    const fVol = len * w * Math.max(0, strip.concreteThicknessM);
    blindingVolM3 += bVol;
    footingConcreteVolM3 += fVol;

    const bConc = calcConcreteMaterials(bVol, strip.blindingMixId, standards);
    const fConc = calcConcreteMaterials(fVol, strip.concreteMixId, standards);
    cementBags += bConc.cementBags + fConc.cementBags;
    sharpSandM3 += bConc.sandM3 + fConc.sandM3;
    graniteM3 += bConc.graniteM3 + fConc.graniteM3;

    if (strip.hasFootingRebar && len > 0) {
      const mainM = len * Math.max(1, strip.mainBarsCount) * lapFactor;
      const spacingM = Math.max(0.08, strip.distSpacingMm / 1000);
      const distCount = Math.ceil(len / spacingM) + 1;
      const distM = distCount * Math.max(0.2, w - 0.1) * lapFactor;
      rebarMeters[strip.barSize] += mainM + distM;
    }
  }

  // Pad Footings
  for (const pad of f.padFootings) {
    const cnt = Math.max(0, pad.count);
    const L = Math.max(0, pad.lengthM);
    const W = Math.max(0, pad.widthM);
    const D = Math.max(0, pad.depthM);
    trenchPitExcVolM3 += cnt * L * W * D;

    const bVol = cnt * L * W * Math.max(0, pad.blindingThicknessM);
    const fVol = cnt * L * W * Math.max(0, pad.concreteThicknessM);
    blindingVolM3 += bVol;
    footingConcreteVolM3 += fVol;

    const bConc = calcConcreteMaterials(bVol, pad.blindingMixId, standards);
    const fConc = calcConcreteMaterials(fVol, pad.concreteMixId, standards);
    cementBags += bConc.cementBags + fConc.cementBags;
    sharpSandM3 += bConc.sandM3 + fConc.sandM3;
    graniteM3 += bConc.graniteM3 + fConc.graniteM3;

    // Bottom mat
    const botSpM = Math.max(0.08, pad.bottomSpacingMm / 1000);
    const botBarsX = L > 0 ? Math.ceil(W / botSpM) + 1 : 0;
    const botBarsY = W > 0 ? Math.ceil(L / botSpM) + 1 : 0;
    const botM = cnt * (botBarsX * (L + 0.1) + botBarsY * (W + 0.1)) * lapFactor;
    rebarMeters[pad.bottomBarSize] += botM;

    // Optional top mat
    if (pad.topMesh) {
      const topSpM = Math.max(0.08, pad.topSpacingMm / 1000);
      const topBarsX = L > 0 ? Math.ceil(W / topSpM) + 1 : 0;
      const topBarsY = W > 0 ? Math.ceil(L / topSpM) + 1 : 0;
      const topM = cnt * (topBarsX * (L + 0.1) + topBarsY * (W + 0.1)) * lapFactor;
      rebarMeters[pad.topBarSize] += topM;
    }

    // Column starter bars
    if (pad.starterBarsPerPad > 0) {
      rebarMeters[pad.starterBarSize] +=
        cnt * pad.starterBarsPerPad * Math.max(0.5, pad.starterBarLengthM) * lapFactor;
    }
  }

  // Raft Slabs
  for (const raft of f.raftSlabs) {
    const area = Math.max(0, raft.areaM2);
    trenchPitExcVolM3 += area * Math.max(0, raft.excavationDepthM);

    const bVol = area * Math.max(0, raft.blindingThicknessM);
    const beamVol =
      Math.max(0, raft.beamGridLengthM) *
      Math.max(0, raft.beamWidthM) *
      Math.max(0, raft.beamDepthM);
    const slabVol = area * Math.max(0, raft.slabThicknessM) + beamVol;
    blindingVolM3 += bVol;
    footingConcreteVolM3 += slabVol;

    const bConc = calcConcreteMaterials(bVol, raft.blindingMixId, standards);
    const sConc = calcConcreteMaterials(slabVol, raft.concreteMixId, standards);
    cementBags += bConc.cementBags + sConc.cementBags;
    sharpSandM3 += bConc.sandM3 + sConc.sandM3;
    graniteM3 += bConc.graniteM3 + sConc.graniteM3;

    const side = Math.sqrt(area);
    if (area > 0) {
      const botSpM = Math.max(0.08, raft.bottomSpacingMm / 1000);
      const botM = (side / botSpM + 1) * side * 2 * lapFactor;
      rebarMeters[raft.bottomBarSize] += botM;

      const topSpM = Math.max(0.08, raft.topSpacingMm / 1000);
      const topM = (side / topSpM + 1) * side * 2 * lapFactor;
      rebarMeters[raft.topBarSize] += topM;
    }
    if (raft.beamGridLengthM > 0) {
      rebarMeters[raft.bottomBarSize] += raft.beamGridLengthM * 6 * lapFactor;
      const links = Math.ceil(raft.beamGridLengthM / 0.2);
      const linkPerim = 2 * (Math.max(0.15, raft.beamWidthM - 0.05) + Math.max(0.15, raft.beamDepthM - 0.05)) + 0.15;
      rebarMeters.Y8 += links * linkPerim * lapFactor;
    }
  }

  // Pile Caps
  for (const cap of f.pileCaps) {
    const cnt = Math.max(0, cap.count);
    const L = Math.max(0, cap.lengthM);
    const W = Math.max(0, cap.widthM);
    trenchPitExcVolM3 += cnt * L * W * Math.max(0, cap.excavationDepthM);

    const bVol = cnt * L * W * Math.max(0, cap.blindingThicknessM);
    const cVol = cnt * L * W * Math.max(0, cap.capThicknessM);
    blindingVolM3 += bVol;
    footingConcreteVolM3 += cVol;

    const bConc = calcConcreteMaterials(bVol, cap.blindingMixId, standards);
    const cConc = calcConcreteMaterials(cVol, cap.concreteMixId, standards);
    cementBags += bConc.cementBags + cConc.cementBags;
    sharpSandM3 += bConc.sandM3 + cConc.sandM3;
    graniteM3 += bConc.graniteM3 + cConc.graniteM3;

    const botSpM = Math.max(0.08, cap.bottomSpacingMm / 1000);
    const botM =
      cnt *
      ((Math.ceil(W / botSpM) + 1) * (L + 0.2) + (Math.ceil(L / botSpM) + 1) * (W + 0.2)) *
      lapFactor;
    rebarMeters[cap.bottomBarSize] += botM;

    if (cap.topMat) {
      const topSpM = Math.max(0.08, cap.topSpacingMm / 1000);
      const topM =
        cnt *
        ((Math.ceil(W / topSpM) + 1) * (L + 0.15) + (Math.ceil(L / topSpM) + 1) * (W + 0.15)) *
        lapFactor;
      rebarMeters[cap.topBarSize] += topM;
    }

    if (cap.starterBarsPerCap > 0) {
      rebarMeters[cap.starterBarSize] +=
        cnt * cap.starterBarsPerCap * Math.max(0.5, cap.starterBarLengthM) * lapFactor;
    }
  }

  // Step 5: Foundation Blockwork
  for (const wall of f.foundationWalls) {
    const len = Math.max(0, wall.lengthM);
    const height = Math.max(0, wall.courses) * courseHeightM;
    const area = len * height;
    subWallAreaM2 += area;

    const blk = area * blocksPerM2;
    const wallThickM = wall.blockSize === '9inch' ? 0.225 : wall.blockSize === '6inch' ? 0.15 : 0.125;
    buriedSubBlockVolM3 += area * 0.7 * wallThickM;

    if (wall.blockSize === '9inch') blocks9 += blk;
    else if (wall.blockSize === '6inch') blocks6 += blk;
    else blocks5 += blk;

    mortarCementBags += blk / getBlocksPerCementBag(wall.blockSize, standards);
    const mortarVolPerM2 =
      (wall.blockSize === '9inch' ? 0.024 : wall.blockSize === '6inch' ? 0.018 : 0.015) * jointFactor;
    mortarSandM3 += calcMortarMaterials(area * mortarVolPerM2, 1, 6, standards).sandM3;
  }

  // Step 6: Hardcore, Anti-Termite, DPM, BRC Mesh, Oversite Concrete
  for (const slab of f.floorSlabs) {
    const area = Math.max(0, slab.areaM2);
    hardcoreVolM3 += area * Math.max(0, slab.hardcoreThicknessM);
    if (slab.includeAntiTermite) {
      antiTermiteLiters += area * Math.max(0, slab.antiTermiteLitersPerM2 || 0.2);
    }
    if (slab.includeDPM) dpmAreaM2 += area;
    if (slab.includeBRCMesh) brcMeshAreaM2 += area;

    const ovVol = area * Math.max(0, slab.oversiteThicknessM);
    oversiteConcreteVolM3 += ovVol;
    const ovConc = calcConcreteMaterials(ovVol, slab.concreteMixId, standards);
    cementBags += ovConc.cementBags;
    sharpSandM3 += ovConc.sandM3;
    graniteM3 += ovConc.graniteM3;
  }

  // Excavation Backfill vs Cart-Away Soil Math
  const displacedVol = blindingVolM3 + footingConcreteVolM3 + buriedSubBlockVolM3;
  const backfillVolM3 = Math.max(0, trenchPitExcVolM3 - displacedVol);
  const cartAwayVolM3 = topsoilVolM3 + Math.min(trenchPitExcVolM3, displacedVol);

  const rebarTotalMeters =
    rebarMeters.Y8 + rebarMeters.Y10 + rebarMeters.Y12 + rebarMeters.Y16 + rebarMeters.Y20;

  return {
    steps: {
      clearedAreaM2,
      topsoilVolM3,
      trenchPitExcVolM3,
      backfillVolM3,
      cartAwayVolM3,
      blindingVolM3,
      footingConcreteVolM3,
      oversiteConcreteVolM3,
      subWallAreaM2,
      subBlocksTotal: blocks9 + blocks6 + blocks5,
      hardcoreVolM3,
      antiTermiteLiters,
      dpmAreaM2,
      brcMeshAreaM2,
      rebarTotalMeters,
    },
    cementBags,
    mortarCementBags,
    sharpSandM3,
    mortarSandM3,
    graniteM3,
    blocks9,
    blocks6,
    blocks5,
    rebarMeters,
  };
}

export function calculateFoundationPhase(state: AppState): PhaseEstimate {
  const { foundation: f, standards, priceBook: pb, overrides } = state;
  const items: MaterialLineItem[] = [];
  const data = calculateSubstructureBreakdown(state);
  const { steps } = data;
  const rebarLen = Math.max(3, standards.rebarStandardLengthM || 12);
  const blocksPerM2 = getBlocksPerM2(standards);
  const sandRate = getEffectiveSharpSandRate(pb);
  const graniteRate = getEffectiveGraniteRate(pb);

  // Step 1: Site Clearance
  if (steps.clearedAreaM2 > 0) {
    items.push(
      makeItem(
        'fnd-clear',
        'site_clearance',
        'foundation',
        'Site Clearance & Topsoil Stripping',
        'Earthworks & DPM',
        steps.clearedAreaM2,
        'm²',
        pb.siteClearancePerM2,
        0,
        overrides,
        false,
        `${steps.topsoilVolM3.toFixed(1)} m³ topsoil stripped`
      )
    );
  }

  // Step 2: Trench / Pit Excavation
  if (steps.trenchPitExcVolM3 > 0) {
    items.push(
      makeItem(
        'fnd-exc',
        'excavation',
        'foundation',
        'Foundation Trench / Pit Excavation & Backfill',
        'Earthworks & DPM',
        steps.trenchPitExcVolM3,
        'm³',
        pb.excavationPerM3,
        0,
        overrides,
        false,
        `Backfill ${steps.backfillVolM3.toFixed(1)}m³ · Cart-away ${steps.cartAwayVolM3.toFixed(1)}m³`
      )
    );
  }

  // Steps 3, 4, 5, 6 Concrete & Mortar Cement / Sand / Granite
  const totalBaseCement = data.cementBags + data.mortarCementBags;
  const cementWithWastage =
    data.cementBags * (1 + standards.wastageConcretePct / 100) +
    data.mortarCementBags * (1 + standards.wastageBlocksPct / 100);
  const effCementWastagePct =
    totalBaseCement > 0
      ? ((cementWithWastage - totalBaseCement) / totalBaseCement) * 100
      : standards.wastageConcretePct;

  const totalBaseSand = data.sharpSandM3 + data.mortarSandM3;
  const sandWithWastage =
    data.sharpSandM3 * (1 + standards.wastageConcretePct / 100) +
    data.mortarSandM3 * (1 + standards.wastageBlocksPct / 100);
  const effSandWastagePct =
    totalBaseSand > 0
      ? ((sandWithWastage - totalBaseSand) / totalBaseSand) * 100
      : standards.wastageConcretePct;

  if (totalBaseCement > 0) {
    items.push(
      makeItem(
        'fnd-cement',
        'cement',
        'foundation',
        `Portland Cement (${standards.cementBagWeightKg}kg) — Blinding, Footings, Oversite & Mortar`,
        'Binders & Aggregates',
        totalBaseCement,
        'bags',
        pb.cementBag50kg,
        effCementWastagePct,
        overrides,
        true,
        `${(steps.blindingVolM3 + steps.footingConcreteVolM3 + steps.oversiteConcreteVolM3).toFixed(1)}m³ concrete + block mortar`
      )
    );
  }

  if (totalBaseSand > 0) {
    items.push(
      makeItem(
        'fnd-sand',
        'sharp_sand',
        'foundation',
        'Sharp Sand (Concrete & Substructure Mortar)',
        'Binders & Aggregates',
        totalBaseSand,
        'm³',
        sandRate,
        effSandWastagePct,
        overrides,
        false,
        pb.sharpSandMode === 'trip'
          ? `≈ ${(sandWithWastage / pb.sharpSandTripM3).toFixed(1)} trips @ ${pb.sharpSandTripM3}m³`
          : undefined
      )
    );
  }

  if (data.graniteM3 > 0) {
    items.push(
      makeItem(
        'fnd-granite',
        'granite',
        'foundation',
        'Granite / Chippings (Blinding, Footings & German Floor)',
        'Binders & Aggregates',
        data.graniteM3,
        'm³',
        graniteRate,
        standards.wastageConcretePct,
        overrides,
        false,
        pb.graniteMode === 'trip'
          ? `≈ ${((data.graniteM3 * (1 + standards.wastageConcretePct / 100)) / pb.graniteTripM3).toFixed(1)} trips @ ${pb.graniteTripM3}m³`
          : undefined
      )
    );
  }

  // Step 4 Rebar (Starter bars & footing mats)
  let totalFndBarLengths = 0;
  for (const dia of ['Y20', 'Y16', 'Y12', 'Y10', 'Y8'] as RebarDiameter[]) {
    const meters = data.rebarMeters[dia];
    if (meters > 0) {
      const lengths = meters / rebarLen;
      totalFndBarLengths += lengths;
      items.push(
        makeItem(
          `fnd-rebar-${dia.toLowerCase()}`,
          getRebarMaterialKey(dia),
          'foundation',
          `${dia} High-Yield Rebar — Footings, Raft/Caps & Starters (${rebarLen}m)`,
          'Reinforcement',
          lengths,
          'lengths',
          getRebarPriceBookRate(dia, pb),
          standards.wastageRebarPct,
          overrides,
          true,
          `${Math.round(meters)}m incl. ${standards.rebarLapHookPercent}% lap`
        )
      );
    }
  }

  if (totalFndBarLengths > 0) {
    items.push(
      makeItem(
        'fnd-wire',
        'binding_wire',
        'foundation',
        'Binding Wire (16G)',
        'Reinforcement',
        Math.max(3, totalFndBarLengths * standards.bindingWireKgPerBar),
        'kg',
        pb.bindingWirePerKg,
        standards.wastageRebarPct,
        overrides,
        true
      )
    );
  }

  // Step 5 Foundation Blockwork
  if (data.blocks9 > 0) {
    items.push(
      makeItem(
        'fnd-blocks9',
        'block_9',
        'foundation',
        '9" (225mm) Foundation Blocks',
        'Masonry',
        data.blocks9,
        'pcs',
        pb.block9Inch,
        standards.wastageBlocksPct,
        overrides,
        true,
        `@${blocksPerM2.toFixed(1)} blocks/m²`
      )
    );
  }
  if (data.blocks6 > 0) {
    items.push(
      makeItem(
        'fnd-blocks6',
        'block_6',
        'foundation',
        '6" (150mm) Foundation Blocks',
        'Masonry',
        data.blocks6,
        'pcs',
        pb.block6Inch,
        standards.wastageBlocksPct,
        overrides,
        true
      )
    );
  }
  if (data.blocks5 > 0) {
    items.push(
      makeItem(
        'fnd-blocks5',
        'block_5',
        'foundation',
        '5" (125mm) Foundation Blocks',
        'Masonry',
        data.blocks5,
        'pcs',
        pb.block5Inch,
        standards.wastageBlocksPct,
        overrides,
        true
      )
    );
  }

  // Step 6 Hardcore, Anti-Termite, DPM, BRC Mesh
  if (steps.hardcoreVolM3 > 0) {
    items.push(
      makeItem(
        'fnd-hardcore',
        'hardcore',
        'foundation',
        'Hardcore / Crushed Laterite Backfill',
        'Earthworks & DPM',
        steps.hardcoreVolM3,
        'm³',
        pb.hardcorePerM3,
        standards.wastageConcretePct,
        overrides,
        false,
        `≈ ${((steps.hardcoreVolM3 * (1 + standards.wastageConcretePct / 100)) / 10).toFixed(1)} tipper trips (10m³)`
      )
    );
  }

  if (steps.antiTermiteLiters > 0) {
    items.push(
      makeItem(
        'fnd-termite',
        'anti_termite',
        'foundation',
        'Anti-Termite Chemical Soil Treatment',
        'Earthworks & DPM',
        steps.antiTermiteLiters,
        'liters',
        pb.antiTermitePerLiter,
        0,
        overrides,
        true
      )
    );
  }

  const dpmRolls = (steps.dpmAreaM2 * 1.1) / 100;
  if (dpmRolls > 0) {
    items.push(
      makeItem(
        'fnd-dpm',
        'dpm_roll',
        'foundation',
        'Damp Proof Membrane (DPM Polythene Roll — 100m²)',
        'Earthworks & DPM',
        dpmRolls,
        'rolls',
        pb.dpmRoll100m2,
        standards.wastageConcretePct,
        overrides,
        true,
        `Covers ${steps.dpmAreaM2.toFixed(0)} m² incl. 10% lap`
      )
    );
  }

  if (steps.brcMeshAreaM2 > 0) {
    items.push(
      makeItem(
        'fnd-brc',
        'brc_mesh',
        'foundation',
        'BRC Welded Wire Mesh (German Floor Slab)',
        'Reinforcement',
        steps.brcMeshAreaM2 * 1.1,
        'm²',
        pb.brcMeshPerM2,
        standards.wastageRebarPct,
        overrides,
        false,
        `${steps.brcMeshAreaM2.toFixed(0)} m² net + 10% lap`
      )
    );
  }

  appendMiscItems(items, f.miscItems, 'foundation', overrides);

  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborCost = materialSubtotal * (pb.laborPctFoundation / 100);
  const totalConcVol = steps.blindingVolM3 + steps.footingConcreteVolM3 + steps.oversiteConcreteVolM3;

  return {
    phaseId: 'foundation',
    title: 'Substructure & Foundation',
    engineeringMetrics: [
      { label: 'Excavation / Spoil', value: `${steps.trenchPitExcVolM3.toFixed(1)} / ${steps.cartAwayVolM3.toFixed(1)} m³` },
      { label: 'Total Concrete', value: `${totalConcVol.toFixed(1)} m³` },
      { label: 'Substructure Blocks', value: `${Math.ceil(steps.subBlocksTotal * (1 + standards.wastageBlocksPct / 100))} pcs` },
      { label: 'Hardcore / DPM', value: `${steps.hardcoreVolM3.toFixed(1)}m³ / ${Math.ceil(dpmRolls)} rolls` },
    ],
    items,
    materialSubtotal,
    laborPercent: pb.laborPctFoundation,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

// =====================================================================
// TAB 3: STRUCTURAL FRAME & MULTI-STORY + BAR BENDING SCHEDULE (BBS)
// =====================================================================
export function calculateStaircaseGeometry(st: AppState['frame']['staircases'][number]) {
  const flights = Math.max(0, st.flightCount);
  const width = Math.max(0.6, st.widthM);
  const waist = Math.max(0.1, st.waistThicknessM);
  const riser = Math.max(0.1, st.riserHeightM);
  const tread = Math.max(0.15, st.treadDepthM);
  const steps = Math.max(1, st.stepsPerFlight);
  const landing = Math.max(0, st.landingAreaM2);

  const stepHypot = Math.hypot(riser, tread);
  const slopeLengthM = steps * stepHypot;
  const waistVolPerFlight = slopeLengthM * waist * width;
  const stepsVolPerFlight = steps * 0.5 * riser * tread * width;
  const landingVol = landing * waist;
  const totalConcreteVolM3 = flights * (waistVolPerFlight + stepsVolPerFlight) + landingVol;

  const formworkM2 =
    flights * (slopeLengthM * width + 2 * slopeLengthM * waist + steps * riser * width) + landing;

  return {
    slopeLengthM,
    totalConcreteVolM3,
    formworkM2,
  };
}

export function calculateFrameScheduleSummary(state: AppState): {
  schedule: FrameScheduleSummary;
  totalConcVol: number;
  cementBags: number;
  sharpSandM3: number;
  graniteM3: number;
  steelColumnMeters: number;
} {
  const { frame: fr, setup, standards } = state;
  const rebarLen = Math.max(3, standards.rebarStandardLengthM || 12);
  const lapFactor = 1 + Math.max(0, standards.rebarLapHookPercent) / 100;

  let totalConcVol = 0;
  let cementBags = 0;
  let sharpSandM3 = 0;
  let graniteM3 = 0;
  let steelColumnMeters = 0;

  let columnFormworkM2 = 0;
  let beamFormworkM2 = 0;
  let slabFormworkM2 = 0;
  let stairFormworkM2 = 0;
  let propsCount = 0;

  const rawMeters: Record<RebarDiameter, number> = {
    Y8: 0,
    Y10: 0,
    Y12: 0,
    Y16: 0,
    Y20: 0,
  };

  // 1. Columns / Stanchions
  for (const col of fr.columnGroups) {
    const cnt = Math.max(0, col.count);
    const h = Math.max(0, col.heightM);
    if (col.materialType === 'steel') {
      steelColumnMeters += cnt * h;
      continue;
    }
    const w = Math.max(0, col.widthM);
    const d = Math.max(0, col.depthM);
    const vol = cnt * w * d * h;
    totalConcVol += vol;
    const conc = calcConcreteMaterials(vol, col.concreteMixId, standards);
    cementBags += conc.cementBags;
    sharpSandM3 += conc.sandM3;
    graniteM3 += conc.graniteM3;

    columnFormworkM2 += cnt * 2 * (w + d) * h;

    rawMeters[col.mainBarSize] += cnt * Math.max(0, col.barsPerMember) * h;

    const spacingM = Math.max(0.08, col.stirrupSpacingMm / 1000);
    const stirrupCnt = Math.ceil(h / spacingM) * cnt;
    const stirrupPerim = 2 * (Math.max(0.1, w - 0.05) + Math.max(0.1, d - 0.05)) + 0.15;
    rawMeters[col.stirrupBarSize] += stirrupCnt * stirrupPerim;
  }

  // 2. Beams (Ground, Floor, Roof)
  for (const beam of fr.beamGroups) {
    const len = Math.max(0, beam.count) * Math.max(0, beam.lengthM);
    const w = Math.max(0, beam.widthM);
    const d = Math.max(0, beam.depthM);
    const vol = len * w * d;
    totalConcVol += vol;
    const conc = calcConcreteMaterials(vol, beam.concreteMixId, standards);
    cementBags += conc.cementBags;
    sharpSandM3 += conc.sandM3;
    graniteM3 += conc.graniteM3;

    beamFormworkM2 += beam.includeSoffitFormwork ? len * (w + 2 * d) : len * (2 * d);

    rawMeters[beam.topBarSize] += len * Math.max(0, beam.topBarsCount);
    rawMeters[beam.bottomBarSize] += len * Math.max(0, beam.bottomBarsCount);

    const spacingM = Math.max(0.08, beam.stirrupSpacingMm / 1000);
    const stirrupCnt = Math.ceil(len / spacingM);
    const stirrupPerim = 2 * (Math.max(0.1, w - 0.05) + Math.max(0.1, d - 0.05)) + 0.15;
    rawMeters[beam.stirrupBarSize] += stirrupCnt * stirrupPerim;
  }

  // 3. Suspended Slabs / Decking
  for (const slab of fr.slabGroups) {
    const area = Math.max(0, slab.areaM2);
    const vol = area * Math.max(0, slab.thicknessM);
    totalConcVol += vol;
    const conc = calcConcreteMaterials(vol, slab.concreteMixId, standards);
    cementBags += conc.cementBags;
    sharpSandM3 += conc.sandM3;
    graniteM3 += conc.graniteM3;

    const fwArea = slab.autoFormwork ? area : Math.max(0, slab.customFormworkAreaM2);
    slabFormworkM2 += fwArea;
    propsCount += fwArea > 0 ? Math.ceil(fwArea / Math.max(0.6, slab.propSpacingM2PerProp || 1.2)) : 0;

    if (area > 0) {
      const side = Math.sqrt(area);
      const mainSp = Math.max(0.08, slab.bottomMainSpacingMm / 1000);
      const distSp = Math.max(0.08, slab.bottomDistSpacingMm / 1000);
      rawMeters[slab.bottomBarSize] += (side / mainSp + 1) * side + (side / distSp + 1) * side;

      if (slab.topCrankedBars) {
        const topSp = Math.max(0.08, slab.topSpacingMm / 1000);
        // Support & cranked top strips account for ~45% double-way coverage
        rawMeters[slab.topBarSize] += (side / topSp + 1) * side * 2 * 0.45;
      }
    }
  }

  // 4. Staircases
  for (const st of fr.staircases) {
    const geom = calculateStaircaseGeometry(st);
    totalConcVol += geom.totalConcreteVolM3;
    const conc = calcConcreteMaterials(geom.totalConcreteVolM3, st.concreteMixId, standards);
    cementBags += conc.cementBags;
    sharpSandM3 += conc.sandM3;
    graniteM3 += conc.graniteM3;

    stairFormworkM2 += geom.formworkM2;

    const totalSlopeRun = Math.max(0, st.flightCount) * geom.slopeLengthM + Math.sqrt(Math.max(0, st.landingAreaM2));
    const mainSp = Math.max(0.08, st.mainSpacingMm / 1000);
    const distSp = Math.max(0.08, st.distSpacingMm / 1000);
    const mainBars = Math.ceil(st.widthM / mainSp) + 1;
    rawMeters[st.mainBarSize] += mainBars * totalSlopeRun * 1.4; // bottom + top starter layer
    const distBars = Math.ceil(totalSlopeRun / distSp) + 1;
    rawMeters[st.distBarSize] += distBars * st.widthM;
  }

  const bbsRows: BBSRow[] = [];
  let totalRebarLengths = 0;
  let totalSteelKg = 0;

  for (const dia of ['Y20', 'Y16', 'Y12', 'Y10', 'Y8'] as RebarDiameter[]) {
    const rawM = rawMeters[dia];
    if (rawM <= 0) continue;
    const withLapM = rawM * lapFactor;
    const lengthsWithWastage = Math.ceil((withLapM / rebarLen) * (1 + standards.wastageRebarPct / 100));
    const unitWeight = REBAR_UNIT_WEIGHT_KG_PER_M[dia];
    const totalWeightKg = lengthsWithWastage * rebarLen * unitWeight;

    totalRebarLengths += lengthsWithWastage;
    totalSteelKg += totalWeightKg;

    bbsRows.push({
      diameter: dia,
      rawMeters: rawM,
      withLapMeters: withLapM,
      lengthsCount: lengthsWithWastage,
      unitWeightKgPerM: unitWeight,
      totalWeightKg,
      totalWeightTons: totalWeightKg / 1000,
    });
  }

  const bindingWireKg =
    totalRebarLengths > 0
      ? Math.ceil(Math.max(5, totalRebarLengths * standards.bindingWireKgPerBar) * (1 + standards.wastageRebarPct / 100))
      : 0;
  const bindingWireRolls25Kg = Math.round((bindingWireKg / 25) * 10) / 10;

  const totalFormworkM2 = columnFormworkM2 + beamFormworkM2 + slabFormworkM2 + stairFormworkM2;
  const reuseFactor = setup.floors > 2 ? 0.6 : setup.floors > 1 ? 0.75 : 1.0;
  const fwWasteMult = 1 + standards.wastageTimberFormworkPct / 100;
  const marineBoardSheets = Math.ceil(((totalFormworkM2 * reuseFactor) / 2.88) * fwWasteMult);
  const timber2x4Lengths = Math.ceil(((totalFormworkM2 * reuseFactor * 1.15) / 3.6) * fwWasteMult);
  const timber2x3Lengths = Math.ceil(((totalFormworkM2 * reuseFactor * 0.9) / 3.6) * fwWasteMult);

  return {
    schedule: {
      bbsRows,
      totalRebarLengths,
      totalSteelKg,
      totalSteelTons: totalSteelKg / 1000,
      bindingWireKg,
      bindingWireRolls25Kg,
      columnFormworkM2,
      beamFormworkM2,
      slabFormworkM2,
      stairFormworkM2,
      totalFormworkM2,
      marineBoardSheets,
      propsCount,
      timber2x4Lengths,
      timber2x3Lengths,
    },
    totalConcVol,
    cementBags,
    sharpSandM3,
    graniteM3,
    steelColumnMeters,
  };
}

export function calculateFrameFormworkArea(state: AppState): number {
  const { schedule } = calculateFrameScheduleSummary(state);
  return Math.round(schedule.totalFormworkM2 * 10) / 10;
}

export function calculateFramePhase(state: AppState): PhaseEstimate {
  const { frame: fr, setup, standards, priceBook: pb, overrides } = state;
  const items: MaterialLineItem[] = [];

  const { schedule, totalConcVol, cementBags, sharpSandM3, graniteM3, steelColumnMeters } =
    calculateFrameScheduleSummary(state);

  const rebarLen = Math.max(3, standards.rebarStandardLengthM || 12);
  const sandRate = getEffectiveSharpSandRate(pb);
  const graniteRate = getEffectiveGraniteRate(pb);

  if (totalConcVol > 0) {
    items.push(
      makeItem(
        'frm-cement',
        'cement',
        'frame',
        `Portland Cement (${standards.cementBagWeightKg}kg)`,
        'Binders & Aggregates',
        cementBags,
        'bags',
        pb.cementBag50kg,
        standards.wastageConcretePct,
        overrides,
        true,
        `${totalConcVol.toFixed(1)} m³ RC across columns, beams, slabs & stairs`
      ),
      makeItem(
        'frm-sand',
        'sharp_sand',
        'frame',
        'Sharp Sand',
        'Binders & Aggregates',
        sharpSandM3,
        'm³',
        sandRate,
        standards.wastageConcretePct,
        overrides,
        false
      ),
      makeItem(
        'frm-granite',
        'granite',
        'frame',
        'Granite / Chippings',
        'Binders & Aggregates',
        graniteM3,
        'm³',
        graniteRate,
        standards.wastageConcretePct,
        overrides,
        false
      )
    );
  }

  if (steelColumnMeters > 0) {
    items.push(
      makeItem(
        'frm-steel-col',
        'steel_truss',
        'frame',
        'Structural Steel Column Stanchions (6.0m H/I-Sections)',
        'Reinforcement',
        steelColumnMeters / 6.0,
        'lengths',
        pb.steelTruss6m,
        standards.wastageRebarPct,
        overrides,
        true,
        `${steelColumnMeters.toFixed(1)}m total stanchion height`
      )
    );
  }

  for (const row of schedule.bbsRows) {
    const baseLengths = row.withLapMeters / rebarLen;
    items.push(
      makeItem(
        `frm-${row.diameter.toLowerCase()}`,
        getRebarMaterialKey(row.diameter),
        'frame',
        `${row.diameter} High-Yield Iron Rods (${rebarLen}m)`,
        'Reinforcement',
        baseLengths,
        'lengths',
        getRebarPriceBookRate(row.diameter, pb),
        standards.wastageRebarPct,
        overrides,
        true,
        `${Math.round(row.withLapMeters)}m (${row.totalWeightKg.toFixed(0)} kg)`
      )
    );
  }

  if (schedule.totalRebarLengths > 0) {
    const baseWire = Math.max(5, (schedule.totalRebarLengths / (1 + standards.wastageRebarPct / 100)) * standards.bindingWireKgPerBar);
    items.push(
      makeItem(
        'frm-wire',
        'binding_wire',
        'frame',
        'Binding Wire (16G)',
        'Reinforcement',
        baseWire,
        'kg',
        pb.bindingWirePerKg,
        standards.wastageRebarPct,
        overrides,
        true,
        `≈ ${(baseWire / 25).toFixed(1)} rolls (25kg/roll)`
      )
    );
  }

  if (schedule.totalFormworkM2 > 0) {
    const reuseFactor = setup.floors > 2 ? 0.6 : setup.floors > 1 ? 0.75 : 1.0;
    const baseBoards = (schedule.totalFormworkM2 * reuseFactor) / 2.88;
    const base2x4 = (schedule.totalFormworkM2 * reuseFactor * 1.15) / 3.6;
    const base2x3 = (schedule.totalFormworkM2 * reuseFactor * 0.9) / 3.6;

    items.push(
      makeItem(
        'frm-plywood',
        'formwork_board',
        'frame',
        'Formwork Marine/Plywood Boards (1.2×2.4m)',
        'Timber & Formwork',
        baseBoards,
        'sheets',
        pb.marineBoardSheet,
        standards.wastageTimberFormworkPct,
        overrides,
        true,
        `${schedule.totalFormworkM2.toFixed(1)} m² total shuttering`
      ),
      makeItem(
        'frm-t2x4',
        'timber_2x4',
        'frame',
        '2×4 Timber — Runners & Joists (3.6m)',
        'Timber & Formwork',
        base2x4,
        'lengths',
        pb.timber2x4,
        standards.wastageTimberFormworkPct,
        overrides,
        true
      ),
      makeItem(
        'frm-t2x3',
        'timber_2x3',
        'frame',
        '2×3 Timber — Bracing & Battens (3.6m)',
        'Timber & Formwork',
        base2x3,
        'lengths',
        pb.timber2x3,
        standards.wastageTimberFormworkPct,
        overrides,
        true
      )
    );
  }

  if (schedule.propsCount > 0) {
    items.push(
      makeItem(
        'frm-props',
        'prop_unit',
        'frame',
        'Bamboo / Adjustable Steel Decking Props',
        'Timber & Formwork',
        schedule.propsCount,
        'props',
        pb.propUnitRate,
        0,
        overrides,
        true,
        `${schedule.slabFormworkM2.toFixed(0)} m² soffit support`
      )
    );
  }

  appendMiscItems(items, fr.miscItems, 'frame', overrides);

  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborCost = materialSubtotal * (pb.laborPctFrame / 100);

  return {
    phaseId: 'frame',
    title: 'Structural Frame & Multi-Story',
    engineeringMetrics: [
      { label: 'RC Concrete Vol', value: `${totalConcVol.toFixed(2)} m³` },
      { label: 'Total Steel Weight', value: `${schedule.totalSteelTons.toFixed(2)} t (${Math.round(schedule.totalSteelKg)} kg)` },
      { label: 'Formwork Area', value: `${schedule.totalFormworkM2.toFixed(1)} m²` },
      { label: 'Decking Props', value: `${schedule.propsCount} props` },
    ],
    items,
    materialSubtotal,
    laborPercent: pb.laborPctFrame,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

// =====================================================================
// TAB 4: WALLS & LINTELS (MULTI-FLOOR & MULTI-ZONE)
// =====================================================================
export function resolveSegmentBlockType(seg: WallSegmentRow): WallBlockType {
  if (seg.blockType) return seg.blockType;
  if (seg.blockSize === '9inch') return '9inch_hollow';
  if (seg.blockSize === '6inch') return '6inch_hollow';
  if (seg.blockSize === '5inch') return '5inch';
  return '6inch_hollow';
}

export interface WallsTotalsSummary {
  grossAreaM2: number;
  openingsAreaM2: number;
  netAreaM2: number;
  interiorWallFacesM2: number;
  exteriorWallFacesM2: number;
  blocks9Hollow: number;
  blocks9Solid: number;
  blocks6Hollow: number;
  blocks5: number;
  bricksCount: number;
  mortarCementBags: number;
  mortarSandM3: number;
  lintelLengthM: number;
  lintelConcreteVolM3: number;
  lintelFormworkM2: number;
  totalDoorCount: number;
  totalWindowCount: number;
  totalArchCurtainCount: number;
}

export function calculateWallsTotals(state: AppState): WallsTotalsSummary {
  const { walls, standards } = state;
  const blocksPerSqm = getBlocksPerM2(standards);
  const bricksPerSqm = 60;
  const jointFactor = Math.max(0.4, (standards.mortarJointMm || 15) / 15);

  let grossAreaM2 = 0;
  let openingsAreaM2 = 0;
  let netAreaM2 = 0;
  let interiorWallFacesM2 = 0;
  let exteriorWallFacesM2 = 0;
  let blocks9Hollow = 0;
  let blocks9Solid = 0;
  let blocks6Hollow = 0;
  let blocks5 = 0;
  let bricksCount = 0;
  let mortarCementBags = 0;
  let mortarSandM3 = 0;
  let lintelLengthM = 0;
  let totalDoorCount = 0;
  let totalWindowCount = 0;
  let totalArchCurtainCount = 0;

  const mortarVolPerM2 = (bt: WallBlockType) => {
    const base =
      bt === '9inch_hollow' || bt === '9inch_solid'
        ? 0.024
        : bt === 'brick'
        ? 0.026
        : bt === '6inch_hollow'
        ? 0.018
        : 0.015;
    return base * jointFactor;
  };

  for (const fl of walls.floors) {
    const floorLabelLow = fl.label.toLowerCase();
    const isFenceZone =
      floorLabelLow.includes('fence') ||
      floorLabelLow.includes('perimeter') ||
      floorLabelLow.includes('gatehouse');

    const flGross = fl.segments.reduce(
      (sum, seg) => sum + Math.max(0, seg.lengthM * seg.heightM),
      0
    );

    const flOpenings = fl.openings.reduce(
      (sum, op) => sum + Math.max(0, op.widthM * op.heightM * op.count),
      0
    );
    totalDoorCount += fl.openings
      .filter((o) => o.kind === 'door')
      .reduce((s, o) => s + Math.max(0, o.count), 0);
    totalWindowCount += fl.openings
      .filter((o) => o.kind === 'window')
      .reduce((s, o) => s + Math.max(0, o.count), 0);
    totalArchCurtainCount += fl.openings
      .filter((o) => o.kind === 'arch' || o.kind === 'curtain_wall')
      .reduce((s, o) => s + Math.max(0, o.count), 0);

    const flDeduct = Math.min(flGross, flOpenings);
    const flNet = Math.max(0, flGross - flDeduct);
    const deductionRatio = flGross > 0 ? flNet / flGross : 1;

    grossAreaM2 += flGross;
    openingsAreaM2 += flDeduct;
    netAreaM2 += flNet;

    let hasContinuousChain = false;
    let hasOpeningsOnly = false;
    let chainLength = 0;

    for (const seg of fl.segments) {
      const bt = resolveSegmentBlockType(seg);
      const segGross = Math.max(0, seg.lengthM * seg.heightM);
      const segNet = segGross * deductionRatio;

      if (bt === 'brick') {
        bricksCount += segNet * bricksPerSqm;
      } else {
        const segBlocks = segNet * blocksPerSqm;
        if (bt === '9inch_hollow') blocks9Hollow += segBlocks;
        else if (bt === '9inch_solid') blocks9Solid += segBlocks;
        else if (bt === '6inch_hollow') blocks6Hollow += segBlocks;
        else blocks5 += segBlocks;
      }

      const mixSandPart = seg.mortarMix === '1:4' ? 4 : 6;
      const segMortar = calcMortarMaterials(
        segNet * mortarVolPerM2(bt),
        1,
        mixSandPart,
        standards
      );
      mortarCementBags += segMortar.cementBags;
      mortarSandM3 += segMortar.sandM3;

      // Classify interior vs exterior plasterable faces
      const segLow = seg.label.toLowerCase();
      const isFenceSeg = isFenceZone || segLow.includes('fence');
      const isExplicitInternal = segLow.includes('internal') || segLow.includes('partition');
      const isExplicitExternal = segLow.includes('external') || segLow.includes('exterior') || segLow.includes('perimeter');
      const isExternalWall =
        isExplicitExternal ||
        (!isExplicitInternal && (bt === '9inch_hollow' || bt === '9inch_solid' || bt === 'brick'));

      if (isFenceSeg) {
        exteriorWallFacesM2 += segNet * 2;
      } else if (isExternalWall) {
        exteriorWallFacesM2 += segNet;
        interiorWallFacesM2 += segNet;
      } else {
        interiorWallFacesM2 += segNet * 2;
      }

      if (seg.lintelType === 'continuous_chain') {
        hasContinuousChain = true;
        chainLength += Math.max(0, seg.lengthM);
      } else if (seg.lintelType === 'openings_only') {
        hasOpeningsOnly = true;
      }
    }

    if (hasContinuousChain) {
      lintelLengthM += chainLength;
    }
    if (hasOpeningsOnly && !hasContinuousChain) {
      lintelLengthM += fl.openings.reduce(
        (sum, op) => sum + (op.widthM + 0.3) * Math.max(0, op.count),
        0
      );
    }
  }

  const lintelConcreteVolM3 = lintelLengthM * 0.225 * 0.225;
  const lintelFormworkM2 = lintelLengthM * (0.225 + 2 * 0.225);

  return {
    grossAreaM2,
    openingsAreaM2,
    netAreaM2,
    interiorWallFacesM2,
    exteriorWallFacesM2,
    blocks9Hollow,
    blocks9Solid,
    blocks6Hollow,
    blocks5,
    bricksCount,
    mortarCementBags,
    mortarSandM3,
    lintelLengthM,
    lintelConcreteVolM3,
    lintelFormworkM2,
    totalDoorCount,
    totalWindowCount,
    totalArchCurtainCount,
  };
}

export function calculateWallsPhase(state: AppState): PhaseEstimate {
  const { walls, standards, priceBook: pb, overrides } = state;
  const items: MaterialLineItem[] = [];

  const summary = calculateWallsTotals(state);
  const blocksPerM2 = getBlocksPerM2(standards);
  const rebarLen = Math.max(3, standards.rebarStandardLengthM || 12);
  const lapFactor = 1 + Math.max(0, standards.rebarLapHookPercent) / 100;

  const lintelConc = calcConcreteMaterials(summary.lintelConcreteVolM3, 'mix-1-2-4', standards);
  const lintelY12 = (summary.lintelLengthM * 4 * lapFactor) / rebarLen;
  const lintelY8 = ((summary.lintelLengthM / 0.2) * 0.85 * lapFactor) / rebarLen;

  const sandRate = getEffectiveSharpSandRate(pb);
  const graniteRate = getEffectiveGraniteRate(pb);

  if (summary.blocks9Hollow > 0) {
    items.push(
      makeItem(
        'wal-b9',
        'block_9',
        'walls',
        '9" (225mm) Hollow Sandcrete Blocks',
        'Masonry',
        summary.blocks9Hollow,
        'pcs',
        pb.block9Inch,
        standards.wastageBlocksPct,
        overrides,
        true,
        `${(summary.blocks9Hollow / blocksPerM2).toFixed(1)} m² @ ${blocksPerM2.toFixed(1)}/m²`
      )
    );
  }
  if (summary.blocks9Solid > 0) {
    items.push(
      makeItem(
        'wal-b9-sol',
        'block_9',
        'walls',
        '9" (225mm) Solid Sandcrete Blocks',
        'Masonry',
        summary.blocks9Solid,
        'pcs',
        pb.block9InchSolid,
        standards.wastageBlocksPct,
        overrides,
        true,
        `${(summary.blocks9Solid / blocksPerM2).toFixed(1)} m² @ ${blocksPerM2.toFixed(1)}/m²`
      )
    );
  }
  if (summary.blocks6Hollow > 0) {
    items.push(
      makeItem(
        'wal-b6',
        'block_6',
        'walls',
        '6" (150mm) Hollow Sandcrete Blocks',
        'Masonry',
        summary.blocks6Hollow,
        'pcs',
        pb.block6Inch,
        standards.wastageBlocksPct,
        overrides,
        true,
        `${(summary.blocks6Hollow / blocksPerM2).toFixed(1)} m² @ ${blocksPerM2.toFixed(1)}/m²`
      )
    );
  }
  if (summary.blocks5 > 0) {
    items.push(
      makeItem(
        'wal-b5',
        'block_5',
        'walls',
        '5" (125mm) Sandcrete Blocks',
        'Masonry',
        summary.blocks5,
        'pcs',
        pb.block5Inch,
        standards.wastageBlocksPct,
        overrides,
        true,
        `${(summary.blocks5 / blocksPerM2).toFixed(1)} m² @ ${blocksPerM2.toFixed(1)}/m²`
      )
    );
  }
  if (summary.bricksCount > 0) {
    items.push(
      makeItem(
        'wal-brick',
        'brick',
        'walls',
        'Burnt / Clay Masonry Bricks',
        'Masonry',
        summary.bricksCount,
        'bricks',
        pb.brickUnit,
        standards.wastageBlocksPct,
        overrides,
        true,
        `${(summary.bricksCount / 60).toFixed(1)} m² @ 60 bricks/m²`
      )
    );
  }

  const totalBaseCement = summary.mortarCementBags + lintelConc.cementBags;
  const cemWeightedWastage =
    totalBaseCement > 0
      ? ((summary.mortarCementBags * (1 + standards.wastageBlocksPct / 100) +
          lintelConc.cementBags * (1 + standards.wastageConcretePct / 100) -
          totalBaseCement) /
          totalBaseCement) *
        100
      : standards.wastageBlocksPct;

  const totalBaseSand = summary.mortarSandM3 + lintelConc.sandM3;
  const sandWeightedWastage =
    totalBaseSand > 0
      ? ((summary.mortarSandM3 * (1 + standards.wastageBlocksPct / 100) +
          lintelConc.sandM3 * (1 + standards.wastageConcretePct / 100) -
          totalBaseSand) /
          totalBaseSand) *
        100
      : standards.wastageBlocksPct;

  if (totalBaseCement > 0) {
    items.push(
      makeItem(
        'wal-cement',
        'cement',
        'walls',
        `Portland Cement (${standards.cementBagWeightKg}kg) — Mortar & Lintels`,
        'Binders & Aggregates',
        totalBaseCement,
        'bags',
        pb.cementBag50kg,
        cemWeightedWastage,
        overrides,
        true,
        `Joint ${standards.mortarJointMm}mm + lintel concrete`
      )
    );
  }
  if (totalBaseSand > 0) {
    items.push(
      makeItem(
        'wal-ssand',
        'sharp_sand',
        'walls',
        'Sharp Sand (Block Mortar & Lintels)',
        'Binders & Aggregates',
        totalBaseSand,
        'm³',
        sandRate,
        sandWeightedWastage,
        overrides,
        false
      )
    );
  }

  if (summary.lintelLengthM > 0) {
    const reuseFactor = 0.5;
    const lintelFwBoards = (summary.lintelFormworkM2 * reuseFactor) / 2.88;
    const lintelFw2x3 = (summary.lintelFormworkM2 * reuseFactor * 0.85) / 3.6;

    items.push(
      makeItem(
        'wal-granite',
        'granite',
        'walls',
        'Granite / Chippings (Lintels 1:2:4)',
        'Binders & Aggregates',
        lintelConc.graniteM3,
        'm³',
        graniteRate,
        standards.wastageConcretePct,
        overrides,
        false,
        `${summary.lintelLengthM.toFixed(1)}m lintel run (${summary.lintelConcreteVolM3.toFixed(2)} m³)`
      ),
      makeItem(
        'wal-y12',
        'iron_y12',
        'walls',
        `Y12 Iron Rods — Lintels 4 Bars (${rebarLen}m)`,
        'Reinforcement',
        lintelY12,
        'lengths',
        pb.ironY12,
        standards.wastageRebarPct,
        overrides,
        true
      ),
      makeItem(
        'wal-y8',
        'iron_y8',
        'walls',
        `Y8 Iron Rods — Lintel Stirrup Rings (${rebarLen}m)`,
        'Reinforcement',
        lintelY8,
        'lengths',
        pb.ironY8,
        standards.wastageRebarPct,
        overrides,
        true
      ),
      makeItem(
        'wal-fw-board',
        'formwork_board',
        'walls',
        'Lintel Formwork Marine/Plywood Boards (1.2×2.4m)',
        'Timber & Formwork',
        lintelFwBoards,
        'sheets',
        pb.marineBoardSheet,
        standards.wastageTimberFormworkPct,
        overrides,
        true,
        `${summary.lintelFormworkM2.toFixed(1)} m² shuttering (2× reuse)`
      ),
      makeItem(
        'wal-fw-2x3',
        'timber_2x3',
        'walls',
        '2×3 Timber — Lintel Shuttering Bracing & Props (3.6m)',
        'Timber & Formwork',
        lintelFw2x3,
        'lengths',
        pb.timber2x3,
        standards.wastageTimberFormworkPct,
        overrides,
        true
      )
    );
  }

  appendMiscItems(items, walls.miscItems, 'walls', overrides);

  const totalBlocks = Math.ceil(
    (summary.blocks9Hollow + summary.blocks9Solid + summary.blocks6Hollow + summary.blocks5) *
      (1 + standards.wastageBlocksPct / 100)
  );
  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborCost = materialSubtotal * (pb.laborPctWalls / 100);

  return {
    phaseId: 'walls',
    title: 'Superstructure Walls & Lintels',
    engineeringMetrics: [
      { label: 'Gross Wall Area', value: `${summary.grossAreaM2.toFixed(1)} m²` },
      { label: 'Openings Deducted', value: `${summary.openingsAreaM2.toFixed(1)} m²` },
      { label: 'Net Wall Area', value: `${summary.netAreaM2.toFixed(1)} m²` },
      {
        label: summary.bricksCount > 0 && totalBlocks === 0 ? 'Bricks' : 'Total Blocks',
        value:
          summary.bricksCount > 0 && totalBlocks === 0
            ? `${Math.ceil(summary.bricksCount * (1 + standards.wastageBlocksPct / 100)).toLocaleString('en-US')} bricks`
            : `${totalBlocks.toLocaleString('en-US')} pcs`,
      },
    ],
    items,
    materialSubtotal,
    laborPercent: pb.laborPctWalls,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

// =====================================================================
// TAB 5: MULTI-WING ROOF GEOMETRY & TRUSS ENGINE
// =====================================================================
export interface RoofMemberItem {
  memberName: string;
  size: RoofMemberSize;
  linearMeters: number;
  marketPieces: number;
}

export interface WingGeometry {
  effectivePitchDegrees: number;
  trussCount: number;
  purlinRows: number;
  slopedAreaM2: number;
  slopedAreaWithLapM2: number;
  sheetCount: number;
  ridgeCapMeters: number;
  valleyMeters: number;
  flashingMeters: number;
  fasciaMeters: number;
  members: {
    tieBeam: RoofMemberItem;
    rafter: RoofMemberItem;
    kingPost: RoofMemberItem;
    strut: RoofMemberItem;
    wallPlate: RoofMemberItem;
    purlin: RoofMemberItem;
  };
}

export function getEffectiveRoofPitchDegrees(wing: RoofWing): number {
  if (wing.pitchMode === 'rise_run') {
    const rise = Math.max(0.5, Math.min(18, wing.riseOver12 || 5.6));
    return (Math.atan(rise / 12) * 180) / Math.PI;
  }
  return Math.max(2, Math.min(60, wing.pitchDegrees || 25));
}

export function calculateRoofWingGeometry(wing: RoofWing): WingGeometry {
  const effLen = Math.max(0, wing.lengthM + 2 * wing.overhangM);
  const effSpan = Math.max(0, wing.spanM + 2 * wing.overhangM);
  const marketLen = Math.max(2.4, wing.marketLengthM || (wing.trussMaterial === 'steel' ? 6.0 : 3.6));
  const trussSpacing = Math.max(0.4, wing.trussSpacingM || 1.2);
  const purlinSpacing = Math.max(0.3, wing.purlinSpacingM || 0.9);
  const valleyMeters = Math.max(0, wing.valleyLengthM || 0);
  const flashingMeters = Math.max(0, wing.flashingLengthM || 0);

  const effPitchDeg =
    wing.roofShape === 'flat_parapet' ? 3 : getEffectiveRoofPitchDegrees(wing);
  const rad = (effPitchDeg * Math.PI) / 180;
  const slopeFactor = 1 / Math.cos(rad);

  const shapeAreaFactor =
    wing.roofShape === 'hip'
      ? 1.05
      : wing.roofShape === 'dutch_gable'
      ? 1.03
      : 1.0;

  const planArea =
    wing.roofShape === 'flat_parapet'
      ? Math.max(0, wing.lengthM * wing.spanM)
      : effLen * effSpan;
  const slopedAreaM2 = planArea * slopeFactor * shapeAreaFactor;
  const lapMultiplier =
    wing.roofShape === 'flat_parapet'
      ? 1.05
      : wing.sheetType === 'stone_coated'
      ? 1.07
      : 1.1;
  const slopedAreaWithLapM2 = slopedAreaM2 * lapMultiplier;

  const effSheetWidth = Math.max(0.3, wing.sheetEffectiveWidthM || 0.85);
  const effSheetLen = Math.max(0.5, (wing.sheetStandardLengthM || 3.6) - Math.max(0, wing.sheetEndOverlapM || 0.15));
  const effSheetArea = effSheetWidth * effSheetLen;
  const sheetCount = slopedAreaWithLapM2 > 0 ? Math.ceil(slopedAreaWithLapM2 / effSheetArea) : 0;

  let ridgeCapMeters = 0;
  if (wing.roofShape === 'gable') {
    ridgeCapMeters = effLen;
  } else if (wing.roofShape === 'hip') {
    const mainRidge = Math.max(0, effLen - effSpan);
    const hipDiagPlan = Math.hypot(effSpan / 2, effSpan / 2);
    ridgeCapMeters = mainRidge + 4 * hipDiagPlan * slopeFactor;
  } else if (wing.roofShape === 'dutch_gable') {
    const mainRidge = Math.max(0, effLen - effSpan * 0.5);
    const hipDiagPlan = Math.hypot(effSpan * 0.25, effSpan / 2);
    ridgeCapMeters = mainRidge + 4 * hipDiagPlan * slopeFactor;
  } else if (wing.roofShape === 'mono') {
    ridgeCapMeters = 0;
  } else {
    ridgeCapMeters = 0;
  }

  let fasciaMeters = 0;
  if (wing.roofShape === 'hip' || wing.roofShape === 'dutch_gable') {
    fasciaMeters = 2 * (effLen + effSpan);
  } else if (wing.roofShape === 'gable' || wing.roofShape === 'mono') {
    fasciaMeters = 2 * effLen + 2 * effSpan * slopeFactor;
  } else {
    fasciaMeters = 0;
  }

  let trussCount = 0;
  let purlinRows = 0;
  let tieBeamLin = 0;
  let rafterLin = 0;
  let kingPostLin = 0;
  let strutLin = 0;
  let wallPlateLin = 0;
  let purlinLin = 0;

  if (wing.roofShape === 'flat_parapet') {
    trussCount = wing.lengthM > 0 ? Math.ceil(wing.lengthM / trussSpacing) + 1 : 0;
    wallPlateLin = 2 * (wing.lengthM + wing.spanM);
    tieBeamLin = trussCount * wing.spanM;
    rafterLin = 0;
    kingPostLin = 0;
    strutLin = 0;
    purlinRows = Math.max(2, Math.ceil(wing.spanM / purlinSpacing));
    purlinLin = purlinRows * wing.lengthM;
  } else {
    trussCount = effLen > 0 ? Math.ceil(effLen / trussSpacing) + 1 : 0;
    wallPlateLin = 2 * (wing.lengthM + wing.spanM);

    const rafterSpanHalf = wing.roofShape === 'mono' ? effSpan : effSpan / 2;
    const singleRafterLen = rafterSpanHalf * slopeFactor + 0.25;
    const raftersPerTruss = wing.roofShape === 'mono' ? 1 : 2;
    const riseHeight = rafterSpanHalf * Math.tan(rad);

    tieBeamLin = wing.roofShape === 'mono' ? trussCount * (effSpan * 0.5) : trussCount * effSpan;
    const hipDiagLin =
      wing.roofShape === 'hip'
        ? 4 * Math.hypot(effSpan / 2, effSpan / 2) * slopeFactor
        : wing.roofShape === 'dutch_gable'
        ? 4 * Math.hypot(effSpan * 0.25, effSpan / 2) * slopeFactor
        : 0;
    rafterLin = trussCount * raftersPerTruss * singleRafterLen + hipDiagLin;
    kingPostLin = wing.roofShape === 'mono' ? trussCount * riseHeight * 0.8 : trussCount * (riseHeight + 0.15);
    const strutsPerTruss = raftersPerTruss === 2 ? 4 : 2;
    const singleStrutLen = Math.hypot(rafterSpanHalf * 0.45, riseHeight * 0.5);
    strutLin = trussCount * strutsPerTruss * singleStrutLen;

    purlinRows = Math.max(2, Math.ceil(singleRafterLen / purlinSpacing)) * raftersPerTruss;
    purlinLin = purlinRows * effLen;
  }

  const mkMember = (
    memberName: string,
    size: RoofMemberSize,
    linearMeters: number
  ): RoofMemberItem => ({
    memberName,
    size,
    linearMeters,
    marketPieces: linearMeters > 0 ? Math.ceil(linearMeters / marketLen) : 0,
  });

  return {
    effectivePitchDegrees: effPitchDeg,
    trussCount,
    purlinRows,
    slopedAreaM2,
    slopedAreaWithLapM2,
    sheetCount,
    ridgeCapMeters,
    valleyMeters,
    flashingMeters,
    fasciaMeters,
    members: {
      tieBeam: mkMember('Tie Beams / Joists', wing.tieBeamSize, tieBeamLin),
      rafter: mkMember('Rafters & Hip Rafters', wing.rafterSize, rafterLin),
      kingPost: mkMember('King Posts / Verticals', wing.kingPostSize, kingPostLin),
      strut: mkMember('Webs & Struts', wing.strutSize, strutLin),
      wallPlate: mkMember('Wall Plates', wing.wallPlateSize, wallPlateLin),
      purlin: mkMember('Purlins / Roof Battens', wing.purlinSize, purlinLin),
    },
  };
}

function getRoofMemberRateAndMeta(
  size: RoofMemberSize,
  pb: PriceBook,
  marketLen: number
): { key: MaterialKey; label: string; rate: number; category: MaterialLineItem['category'] } {
  const lenTag = `${marketLen.toFixed(1)}m`;
  if (size === '2x6') {
    return { key: 'timber_2x6', label: `2×6 Hardwood Timber (${lenTag})`, rate: pb.timber2x6, category: 'Timber & Formwork' };
  }
  if (size === '2x4') {
    return { key: 'timber_2x4', label: `2×4 Hardwood Timber (${lenTag})`, rate: pb.timber2x4, category: 'Timber & Formwork' };
  }
  if (size === '2x3') {
    return { key: 'timber_2x3', label: `2×3 Timber (${lenTag})`, rate: pb.timber2x3, category: 'Timber & Formwork' };
  }
  if (size === '2x2') {
    return { key: 'timber_2x2', label: `2×2 Timber (${lenTag})`, rate: pb.timber2x2, category: 'Timber & Formwork' };
  }
  if (size === 'steel_truss') {
    return { key: 'steel_truss', label: `Steel Truss Sections (${lenTag})`, rate: pb.steelTruss6m, category: 'Roofing' };
  }
  return { key: 'steel_purlin', label: `Steel Z-Purlins / Battens (${lenTag})`, rate: pb.steelPurlin6m, category: 'Roofing' };
}

export function calculateRoofPhase(state: AppState): PhaseEstimate {
  const { roof: rf, standards, priceBook: pb, overrides } = state;
  const items: MaterialLineItem[] = [];
  const rw = standards.wastageRoofingPct;
  const tw = standards.wastageTimberFormworkPct;

  let totalSlopedAreaM2 = 0;
  let totalSlopedWithLapM2 = 0;
  let totalSheetCount = 0;
  let totalRidgeMeters = 0;
  let totalValleyMeters = 0;
  let totalFlashingMeters = 0;
  let totalFasciaMeters = 0;

  // Aggregate structural roof members by (memberSize + marketLengthM)
  const memberTotals = new Map<
    string,
    { size: RoofMemberSize; marketLen: number; linearMeters: number; pieces: number; roles: Set<string> }
  >();

  for (const wing of rf.wings) {
    const geom = calculateRoofWingGeometry(wing);
    const marketLen = Math.max(2.4, wing.marketLengthM || (wing.trussMaterial === 'steel' ? 6.0 : 3.6));
    totalSlopedAreaM2 += geom.slopedAreaM2;
    totalSlopedWithLapM2 += geom.slopedAreaWithLapM2;
    totalSheetCount += geom.sheetCount;
    totalRidgeMeters += geom.ridgeCapMeters;
    totalValleyMeters += geom.valleyMeters;
    totalFlashingMeters += geom.flashingMeters;
    totalFasciaMeters += geom.fasciaMeters;

    const allMembers = [
      geom.members.tieBeam,
      geom.members.rafter,
      geom.members.kingPost,
      geom.members.strut,
      geom.members.wallPlate,
      geom.members.purlin,
    ];

    for (const m of allMembers) {
      if (m.linearMeters <= 0) continue;
      const mapKey = `${m.size}__${marketLen.toFixed(1)}`;
      const existing = memberTotals.get(mapKey);
      const roleShort = m.memberName.split(' / ')[0];
      if (existing) {
        existing.linearMeters += m.linearMeters;
        existing.pieces = existing.linearMeters / marketLen;
        existing.roles.add(roleShort);
      } else {
        memberTotals.set(mapKey, {
          size: m.size,
          marketLen,
          linearMeters: m.linearMeters,
          pieces: m.linearMeters / marketLen,
          roles: new Set([roleShort]),
        });
      }
    }
  }

  const sheetRate = getEffectiveRoofSheetRate(pb);
  const ridgeCapPieces = totalRidgeMeters / 1.8;
  const valleyPieces = totalValleyMeters / 3.0;
  const flashingPieces = totalFlashingMeters / 3.0;
  const fasciaBoardLengths = totalFasciaMeters / 3.6;
  const roofingNailsKg = totalSlopedAreaM2 * 0.08;

  if (totalSlopedWithLapM2 > 0) {
    items.push(
      makeItem(
        'rf-sheets',
        'roof_sheets',
        'roof',
        'Roofing Sheets / Tiles (incl. Overlap)',
        'Roofing',
        totalSlopedWithLapM2,
        'm²',
        sheetRate,
        rw,
        overrides,
        false,
        `≈ ${Math.ceil(totalSheetCount * (1 + rw / 100))} sheets across ${rf.wings.length} wing(s)`
      )
    );
  }

  if (ridgeCapPieces > 0) {
    items.push(
      makeItem(
        'rf-ridge',
        'ridge_cap',
        'roof',
        'Ridge & Hip Caps (1.8m lengths)',
        'Roofing',
        ridgeCapPieces,
        'pcs',
        pb.ridgeCapUnit,
        rw,
        overrides,
        true,
        `${totalRidgeMeters.toFixed(1)}m total ridge/hip run`
      )
    );
  }

  if (valleyPieces > 0) {
    items.push(
      makeItem(
        'rf-valley',
        'valley_gutter',
        'roof',
        'Roof Valley Gutters (3.0m lengths)',
        'Roofing',
        valleyPieces,
        'pcs',
        pb.valleyGutter3m,
        rw,
        overrides,
        true,
        `${totalValleyMeters.toFixed(1)}m valley run`
      )
    );
  }

  if (flashingPieces > 0) {
    items.push(
      makeItem(
        'rf-flashing',
        'roof_flashing',
        'roof',
        'Apron / Parapet Flashing (3.0m lengths)',
        'Roofing',
        flashingPieces,
        'pcs',
        pb.flashing3m,
        rw,
        overrides,
        true,
        `${totalFlashingMeters.toFixed(1)}m flashing run`
      )
    );
  }

  if (fasciaBoardLengths > 0) {
    items.push(
      makeItem(
        'rf-fascia',
        'fascia_board',
        'roof',
        'Fascia Boards (3.6m lengths)',
        'Roofing',
        fasciaBoardLengths,
        'lengths',
        pb.fasciaBoard36m,
        rw,
        overrides,
        true,
        `${totalFasciaMeters.toFixed(1)}m eaves & barge perimeter`
      )
    );
  }

  if (roofingNailsKg > 0) {
    items.push(
      makeItem(
        'rf-nails',
        'roofing_nails',
        'roof',
        'Roofing Nails, Screws & EPDM Washers',
        'Roofing',
        roofingNailsKg,
        'kg',
        pb.roofingNailsKg,
        rw,
        overrides,
        true
      )
    );
  }

  for (const [mapKey, entry] of memberTotals.entries()) {
    const meta = getRoofMemberRateAndMeta(entry.size, pb, entry.marketLen);
    const isSteel = entry.size === 'steel_truss' || entry.size === 'steel_purlin';
    const roleSummary = Array.from(entry.roles).join(', ');
    items.push(
      makeItem(
        `rf-mem-${mapKey}`,
        meta.key,
        'roof',
        `${meta.label} — ${roleSummary}`,
        meta.category,
        entry.pieces,
        'lengths',
        meta.rate,
        isSteel ? rw : tw,
        overrides,
        true,
        `${Math.round(entry.linearMeters)} linear m total`
      )
    );
  }

  appendMiscItems(items, rf.miscItems, 'roof', overrides);

  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborCost = materialSubtotal * (pb.laborPctRoof / 100);

  return {
    phaseId: 'roof',
    title: `Roofing (${rf.wings.length} ${rf.wings.length === 1 ? 'Wing' : 'Wings'})`,
    engineeringMetrics: [
      { label: 'Actual Sloped Area', value: `${totalSlopedAreaM2.toFixed(1)} m²` },
      { label: 'Sheets (w/ Lap)', value: `${Math.ceil(totalSheetCount * (1 + rw / 100))} pcs` },
      { label: 'Ridge/Hip Caps', value: `${Math.ceil(ridgeCapPieces * (1 + rw / 100))} pcs` },
      { label: 'Fascia Boards', value: `${Math.ceil(fasciaBoardLengths * (1 + rw / 100))} len` },
    ],
    items,
    materialSubtotal,
    laborPercent: pb.laborPctRoof,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

// =====================================================================
// TAB 6: DETAILED FINISHES, JOINERY & MEP
// =====================================================================
export function calculateAutoPlasterArea(state: AppState): {
  internalWallM2: number;
  externalWallM2: number;
  wallPlasterM2: number;
  soffitM2: number;
  totalPlasterM2: number;
} {
  const wallTotals = calculateWallsTotals(state);
  const internalWallM2 = wallTotals.interiorWallFacesM2;
  const externalWallM2 = wallTotals.exteriorWallFacesM2;
  const wallPlasterM2 = internalWallM2 + externalWallM2;
  const soffitM2 = isFramePhaseVisible(state.setup)
    ? state.frame.slabGroups.reduce((s, r) => s + Math.max(0, r.areaM2), 0)
    : 0;

  let totalPlasterM2 = 0;
  for (const zone of state.finishes.plasterZones) {
    let area = Math.max(0, zone.customAreaM2);
    if (zone.autoPullFromWalls) {
      if (zone.surfaceKind === 'internal_wall') area += internalWallM2;
      else if (zone.surfaceKind === 'external_wall') area += externalWallM2;
      else if (zone.surfaceKind === 'soffit') area += soffitM2;
      else area += wallPlasterM2 + (zone.includeSoffits ? soffitM2 : 0);
    }
    totalPlasterM2 += area;
  }
  return { internalWallM2, externalWallM2, wallPlasterM2, soffitM2, totalPlasterM2 };
}

export function calculateAutoPaintAreas(state: AppState): {
  internalWallsM2: number;
  externalWallsM2: number;
  ceilingM2: number;
  allWallsCeilingM2: number;
} {
  const wallTotals = calculateWallsTotals(state);
  const internalWallsM2 = Math.round(wallTotals.interiorWallFacesM2);
  const externalWallsM2 = Math.round(wallTotals.exteriorWallFacesM2);
  const ceilingM2 = Math.round(
    state.finishes.ceilingZones.reduce((s, c) => s + Math.max(0, c.areaM2), 0)
  );
  const allWallsCeilingM2 = internalWallsM2 + externalWallsM2 + ceilingM2;
  return { internalWallsM2, externalWallsM2, ceilingM2, allWallsCeilingM2 };
}

export function calculateAutoPaintableArea(state: AppState): number {
  return calculateAutoPaintAreas(state).allWallsCeilingM2;
}

export function resolveOpeningPresetRate(
  presetKey: AppState['finishes']['openingItems'][number]['presetKey'],
  customRate: number,
  pb: PriceBook
): number {
  if (presetKey === 'security_door') return pb.securityDoorUnit;
  if (presetKey === 'flush_door' || presetKey === 'frame_shutter') return pb.flushDoorUnit;
  if (presetKey === 'window') return pb.windowUnit;
  if (presetKey === 'lock_ironmongery') return pb.lockIronmongerySet;
  if (presetKey === 'burglary_proof') return pb.burglaryProofUnit;
  if (presetKey === 'stair_handrail' || presetKey === 'balcony_balustrade')
    return pb.handrailBalustradePerM;
  return customRate;
}

export function resolveMEPPresetRate(
  presetKey: AppState['finishes']['mepItems'][number]['presetKey'],
  customRate: number,
  pb: PriceBook
): number {
  if (presetKey === 'conduit_pack') return pb.conduitPackRate;
  if (presetKey === 'cable_1_5mm') return pb.cable1_5mmCoil;
  if (presetKey === 'cable_2_5mm') return pb.cable2_5mmCoil;
  if (presetKey === 'cable_4mm') return pb.cable4mmCoil;
  if (presetKey === 'cable_16mm') return pb.cable16mmPerM;
  if (presetKey === 'db_board') return pb.dbBoardRate;
  if (presetKey === 'light_point') return pb.lightPointRate;
  if (presetKey === 'socket_point') return pb.socketPointRate;
  if (presetKey === 'pipe_run') return pb.pipeRunPerM;
  if (presetKey === 'drainage_pipe') return pb.drainagePipe3mRate;
  if (presetKey === 'wc') return pb.wcUnitRate;
  if (presetKey === 'washbasin') return pb.washbasinRate;
  if (presetKey === 'shower_mixer') return pb.showerSetRate;
  if (presetKey === 'water_heater') return pb.waterHeaterRate;
  if (presetKey === 'septic_soakaway') return pb.septicSoakawayRate;
  return customRate;
}

export function calculatePaintZoneContainers(
  areaM2: number,
  primerCoats: number,
  finishCoats: number,
  coverageM2PerLiter: number,
  isGlossOil: boolean
): {
  totalLiters: number;
  primerDrums20L: number;
  finishDrums20L: number;
  finishGallons4L: number;
  glossTins4L: number;
} {
  const cov = Math.max(3, coverageM2PerLiter || 11);
  const primerLiters = (Math.max(0, areaM2) * Math.max(0, primerCoats)) / cov;
  const finishLiters = (Math.max(0, areaM2) * Math.max(0, finishCoats)) / cov;
  const primerDrums20L = primerLiters / 20;

  if (isGlossOil) {
    return {
      totalLiters: primerLiters + finishLiters,
      primerDrums20L,
      finishDrums20L: 0,
      finishGallons4L: 0,
      glossTins4L: finishLiters > 0 ? Math.ceil(finishLiters / 4) : 0,
    };
  }

  let finishDrums20L = Math.floor(finishLiters / 20);
  const remLiters = finishLiters - finishDrums20L * 20;
  let finishGallons4L = remLiters > 0.25 ? Math.ceil(remLiters / 4) : 0;
  if (finishGallons4L >= 5) {
    finishDrums20L += 1;
    finishGallons4L = 0;
  }

  return {
    totalLiters: primerLiters + finishLiters,
    primerDrums20L,
    finishDrums20L,
    finishGallons4L,
    glossTins4L: 0,
  };
}

export function calculateFinishesPhase(
  state: AppState,
  structuralSubtotalForMEP?: number
): PhaseEstimate {
  const { finishes: fn, standards, priceBook: pb, overrides } = state;
  const items: MaterialLineItem[] = [];

  const sandRate = getEffectiveSharpSandRate(pb);
  const plasterSandRate = getEffectivePlasterSandRate(pb);
  const plasterAreas = calculateAutoPlasterArea(state);
  const paintAreas = calculateAutoPaintAreas(state);

  // 6A: Plastering & Rendering
  let totalPlasterArea = 0;
  let plasterCementBags = 0;
  let plasterSandM3 = 0;

  for (const zone of fn.plasterZones) {
    let area = Math.max(0, zone.customAreaM2);
    if (zone.autoPullFromWalls) {
      if (zone.surfaceKind === 'internal_wall') area += plasterAreas.internalWallM2;
      else if (zone.surfaceKind === 'external_wall') area += plasterAreas.externalWallM2;
      else if (zone.surfaceKind === 'soffit') area += plasterAreas.soffitM2;
      else area += plasterAreas.wallPlasterM2 + (zone.includeSoffits ? plasterAreas.soffitM2 : 0);
    }
    totalPlasterArea += area;
    const wetVol = area * (Math.max(5, zone.thicknessMm) / 1000);
    const mortar = calcMortarMaterials(
      wetVol,
      Math.max(1, zone.cementRatio),
      Math.max(1, zone.sandRatio),
      standards
    );
    plasterCementBags += mortar.cementBags;
    plasterSandM3 += mortar.sandM3;
  }

  if (totalPlasterArea > 0) {
    items.push(
      makeItem(
        'fin-pl-cem',
        'cement',
        'finishes',
        `Portland Cement (${standards.cementBagWeightKg}kg) — Plastering & Render`,
        'Binders & Aggregates',
        plasterCementBags,
        'bags',
        pb.cementBag50kg,
        standards.wastagePaintCeilingPct,
        overrides,
        true,
        `${totalPlasterArea.toFixed(0)} m² across ${fn.plasterZones.length} zone(s)`
      ),
      makeItem(
        'fin-pl-sand',
        'plaster_sand',
        'finishes',
        'Plaster / Soft Sand',
        'Binders & Aggregates',
        plasterSandM3,
        'm³',
        plasterSandRate,
        standards.wastagePaintCeilingPct,
        overrides,
        false,
        pb.plasterSandMode === 'trip'
          ? `≈ ${((plasterSandM3 * (1 + standards.wastagePaintCeilingPct / 100)) / pb.plasterSandTripM3).toFixed(1)} trips @ ${pb.plasterSandTripM3}m³`
          : undefined
      )
    );
  }

  // 6B: Screeding & Tiling
  let floorCartons = 0;
  let wallCartons = 0;
  let floorTileArea = 0;
  let wallTileArea = 0;
  let skirtingArea = 0;
  let graniteStepArea = 0;
  let screedCementBags = 0;
  let screedSandM3 = 0;
  let groutKg = 0;

  for (const tz of fn.tilingZones) {
    const area = Math.max(0, tz.areaM2);
    const computedCov =
      tz.tileWidthMm > 0 && tz.tileLengthMm > 0 && tz.piecesPerCarton > 0
        ? (tz.tileWidthMm / 1000) * (tz.tileLengthMm / 1000) * tz.piecesPerCarton
        : tz.cartonCoverageM2;
    const cov = Math.max(0.3, computedCov || tz.cartonCoverageM2 || 1.44);

    if (tz.kind === 'floor') {
      floorTileArea += area;
      floorCartons += area / cov;
      const screedVol = area * (Math.max(0, tz.screedThicknessMm) / 1000);
      const screed = calcMortarMaterials(screedVol, 1, 4, standards);
      screedCementBags += screed.cementBags;
      screedSandM3 += screed.sandM3;
    } else if (tz.kind === 'wall') {
      wallTileArea += area;
      wallCartons += area / cov;
    } else if (tz.kind === 'skirting') {
      skirtingArea += area;
    } else if (tz.kind === 'granite_step') {
      graniteStepArea += area;
    }

    if (tz.includeGrout) {
      groutKg += area * 0.35;
    }
  }

  const adhesiveBags = (floorTileArea + wallTileArea + skirtingArea + graniteStepArea) / 4.5;

  if (floorCartons > 0) {
    items.push(
      makeItem(
        'fin-ftiles',
        'floor_tiles',
        'finishes',
        'Floor Tiles',
        'Finishes & MEP',
        floorCartons,
        'cartons',
        pb.floorTileCarton,
        standards.wastageTilingPct,
        overrides,
        true,
        `${floorTileArea.toFixed(0)} m² floor area`
      )
    );
  }
  if (wallCartons > 0) {
    items.push(
      makeItem(
        'fin-wtiles',
        'wall_tiles',
        'finishes',
        'Wall Tiles (Bathrooms & Kitchen)',
        'Finishes & MEP',
        wallCartons,
        'cartons',
        pb.wallTileCarton,
        standards.wastageTilingPct,
        overrides,
        true,
        `${wallTileArea.toFixed(0)} m² wall area`
      )
    );
  }
  if (skirtingArea > 0) {
    items.push(
      makeItem(
        'fin-skirt',
        'floor_tiles',
        'finishes',
        'Tile Skirting (Perimeter)',
        'Finishes & MEP',
        skirtingArea,
        'm²',
        pb.skirtingTileM2,
        standards.wastageTilingPct,
        overrides,
        false
      )
    );
  }
  if (graniteStepArea > 0) {
    items.push(
      makeItem(
        'fin-granite-step',
        'custom_misc',
        'finishes',
        'Granite Stair Treads, Risers & Steps',
        'Finishes & MEP',
        graniteStepArea,
        'm²',
        pb.graniteStepM2,
        standards.wastageTilingPct,
        overrides,
        false
      )
    );
  }
  if (screedCementBags > 0) {
    items.push(
      makeItem(
        'fin-sc-cem',
        'cement',
        'finishes',
        `Portland Cement (${standards.cementBagWeightKg}kg) — Floor Screeding (1:4)`,
        'Binders & Aggregates',
        screedCementBags,
        'bags',
        pb.cementBag50kg,
        standards.wastageTilingPct,
        overrides,
        true
      ),
      makeItem(
        'fin-sc-sand',
        'sharp_sand',
        'finishes',
        'Sharp Sand (Floor Screeding)',
        'Binders & Aggregates',
        screedSandM3,
        'm³',
        sandRate,
        standards.wastageTilingPct,
        overrides,
        false
      )
    );
  }
  if (adhesiveBags > 0) {
    items.push(
      makeItem(
        'fin-adh',
        'tile_adhesive',
        'finishes',
        'Tile Adhesive (20kg Bags)',
        'Finishes & MEP',
        adhesiveBags,
        'bags',
        pb.tileAdhesiveBag,
        standards.wastageTilingPct,
        overrides,
        true
      )
    );
  }
  if (groutKg > 0) {
    items.push(
      makeItem(
        'fin-grout',
        'white_grout',
        'finishes',
        'White Cement / Tile Grout',
        'Finishes & MEP',
        groutKg,
        'kg',
        pb.whiteCementGroutKg,
        standards.wastageTilingPct,
        overrides,
        true
      )
    );
  }

  // 6C: Ceiling System (POP, PVC Strips, Gypsum/Acoustic)
  let popArea = 0;
  let pvcArea = 0;
  let gypsumArea = 0;
  let timberCeilingFrameArea = 0;
  let steelCeilingFrameArea = 0;

  for (const cz of fn.ceilingZones) {
    const area = Math.max(0, cz.areaM2);
    if (cz.ceilingType === 'pop') {
      popArea += area;
    } else if (cz.ceilingType === 'gypsum_acoustic') {
      gypsumArea += area;
      if (cz.frameType === 'steel_channel') steelCeilingFrameArea += area;
      else timberCeilingFrameArea += area;
    } else {
      pvcArea += area;
      if (cz.frameType === 'steel_channel') steelCeilingFrameArea += area;
      else timberCeilingFrameArea += area;
    }
  }

  if (popArea > 0) {
    items.push(
      makeItem(
        'fin-pop-bag',
        'ceiling_unit',
        'finishes',
        'POP Plaster Bags (25kg)',
        'Finishes & MEP',
        popArea / 2.4,
        'bags',
        pb.popPlasterBag,
        standards.wastagePaintCeilingPct,
        overrides,
        true,
        `${popArea.toFixed(0)} m² cast POP`
      ),
      makeItem(
        'fin-pop-fib',
        'pop_fibre',
        'finishes',
        'POP Casting Fibre Rolls',
        'Finishes & MEP',
        popArea / 12,
        'rolls',
        pb.popFibreRoll,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      ),
      makeItem(
        'fin-pop-wire',
        'binding_wire',
        'finishes',
        'Galvanized Binding Wire & Nails (POP Suspension)',
        'Finishes & MEP',
        popArea * 0.15,
        'kg',
        pb.galvBindingWireKg,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (pvcArea > 0) {
    const estPerimeter = Math.sqrt(pvcArea) * 4;
    items.push(
      makeItem(
        'fin-pvc-pan',
        'ceiling_unit',
        'finishes',
        'PVC Strip Ceiling Panels (2.88m²/pack)',
        'Finishes & MEP',
        pvcArea / 2.88,
        'panels',
        pb.pvcAcousticPanel,
        standards.wastagePaintCeilingPct,
        overrides,
        true,
        `${pvcArea.toFixed(0)} m² PVC ceiling`
      ),
      makeItem(
        'fin-pvc-corn',
        'ceiling_unit',
        'finishes',
        'PVC Cornice & Wall Angle Trim (3.0m)',
        'Finishes & MEP',
        estPerimeter / 3.0,
        'lengths',
        pb.pvcCornice3m,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (gypsumArea > 0) {
    const estPerimeter = Math.sqrt(gypsumArea) * 4;
    items.push(
      makeItem(
        'fin-gyp-board',
        'ceiling_unit',
        'finishes',
        'Gypsum / Acoustic Ceiling Boards (1.2×2.4m)',
        'Finishes & MEP',
        gypsumArea / 2.88,
        'sheets',
        pb.gypsumBoardSheet,
        standards.wastagePaintCeilingPct,
        overrides,
        true,
        `${gypsumArea.toFixed(0)} m² board ceiling`
      ),
      makeItem(
        'fin-gyp-ang',
        'ceiling_unit',
        'finishes',
        'Perimeter Wall Angle Trim (3.0m)',
        'Finishes & MEP',
        estPerimeter / 3.0,
        'lengths',
        pb.wallAngle3m,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (timberCeilingFrameArea > 0) {
    items.push(
      makeItem(
        'fin-pvc-nog',
        'timber_2x2',
        'finishes',
        '2×2 Timber — Ceiling Noggins (3.6m)',
        'Timber & Formwork',
        (timberCeilingFrameArea * 3.4) / 3.6,
        'lengths',
        pb.timber2x2,
        standards.wastageTimberFormworkPct,
        overrides,
        true
      )
    );
  }
  if (steelCeilingFrameArea > 0) {
    items.push(
      makeItem(
        'fin-ceil-stl',
        'steel_channel',
        'finishes',
        'Steel Ceiling Furring Channels & Runners (3.0m)',
        'Finishes & MEP',
        (steelCeilingFrameArea * 3.4) / 3.0,
        'lengths',
        pb.steelCeilingChannel3m,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }

  // 6D: Doors, Windows & Metalwork
  for (const op of fn.openingItems) {
    if (op.count <= 0) continue;
    const rate = resolveOpeningPresetRate(op.presetKey, op.customUnitRate, pb);
    items.push(
      makeItem(
        `fin-op-${op.id}`,
        'doors_windows',
        'finishes',
        op.label || 'Door / Window / Metalwork',
        'Finishes & MEP',
        op.count,
        op.unit || 'units',
        rate,
        0,
        overrides,
        op.unit !== 'm'
      )
    );
  }

  // 6E: Painting (Interior, Exterior, Ceiling, Gloss Oil — Drums + 4L Gallons)
  const totalCeilingArea = popArea + pvcArea + gypsumArea;
  let totalPaintArea = 0;
  let totalPrimerDrums = 0;
  let intDrums = 0;
  let extDrums = 0;
  let ceilDrums = 0;
  let totalGallons4L = 0;
  let glossTins4L = 0;

  for (const pz of fn.paintingZones) {
    const src = pz.autoPullSource ?? (pz.autoPullWallsCeiling ? 'all_walls_ceiling' : 'none');
    let autoArea = 0;
    if (src === 'internal_walls') autoArea = paintAreas.internalWallsM2;
    else if (src === 'external_walls') autoArea = paintAreas.externalWallsM2;
    else if (src === 'ceiling_only') autoArea = paintAreas.ceilingM2;
    else if (src === 'all_walls_ceiling') autoArea = paintAreas.allWallsCeilingM2;

    const area = autoArea + Math.max(0, pz.customAreaM2);
    totalPaintArea += area;
    const containers = calculatePaintZoneContainers(
      area,
      pz.primerCoats,
      pz.finishCoats,
      pz.coverageM2PerLiter || 11,
      pz.paintType === 'gloss_oil'
    );

    totalPrimerDrums += containers.primerDrums20L;
    if (pz.paintType === 'gloss_oil') {
      glossTins4L += containers.glossTins4L;
    } else if (pz.paintType === 'exterior_weathershield') {
      extDrums += containers.finishDrums20L;
      totalGallons4L += containers.finishGallons4L;
    } else if (pz.paintType === 'ceiling_paint') {
      ceilDrums += containers.finishDrums20L;
      totalGallons4L += containers.finishGallons4L;
    } else {
      intDrums += containers.finishDrums20L;
      totalGallons4L += containers.finishGallons4L;
    }
  }

  if (totalPrimerDrums > 0) {
    items.push(
      makeItem(
        'fin-primer',
        'paint_primer',
        'finishes',
        'Wall Primer / Undercoat (20L Drums)',
        'Finishes & MEP',
        totalPrimerDrums,
        'drums',
        pb.paintPrimerDrum20L,
        standards.wastagePaintCeilingPct,
        overrides,
        true,
        `${totalPaintArea.toFixed(0)} m² primed`
      )
    );
  }
  if (intDrums > 0) {
    items.push(
      makeItem(
        'fin-paint-int',
        'paint_drum',
        'finishes',
        'Interior Emulsion / Silk Paint (20L Drums)',
        'Finishes & MEP',
        intDrums,
        'drums',
        pb.interiorPaintDrum20L,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (extDrums > 0) {
    items.push(
      makeItem(
        'fin-paint-ext',
        'paint_drum',
        'finishes',
        'Exterior Weather-Shield Paint (20L Drums)',
        'Finishes & MEP',
        extDrums,
        'drums',
        pb.exteriorPaintDrum20L,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (ceilDrums > 0) {
    items.push(
      makeItem(
        'fin-paint-ceil',
        'paint_drum',
        'finishes',
        'Ceiling Acrylic White Paint (20L Drums)',
        'Finishes & MEP',
        ceilDrums,
        'drums',
        pb.ceilingPaintDrum20L,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }
  if (totalGallons4L > 0) {
    items.push(
      makeItem(
        'fin-paint-4l',
        'paint_gallon',
        'finishes',
        'Top-Up Emulsion / Acrylic Paint (4L Gallons)',
        'Finishes & MEP',
        totalGallons4L,
        'gallons',
        pb.paintGallon4L,
        0,
        overrides,
        true
      )
    );
  }
  if (glossTins4L > 0) {
    items.push(
      makeItem(
        'fin-paint-gloss',
        'paint_gallon',
        'finishes',
        'Gloss Oil Paint — Timber & Metalwork (4L Tins)',
        'Finishes & MEP',
        glossTins4L,
        'tins',
        pb.glossOilPaint4L,
        standards.wastagePaintCeilingPct,
        overrides,
        true
      )
    );
  }

  // 6F: Electrical & Plumbing (MEP)
  const needsStructBase = fn.mepItems.some((m) => m.mode === 'percentage');
  const structBase = needsStructBase
    ? structuralSubtotalForMEP ??
      calculateFoundationPhase(state).phaseTotal +
        (isFramePhaseVisible(state.setup) ? calculateFramePhase(state).phaseTotal : 0) +
        calculateWallsPhase(state).phaseTotal +
        calculateRoofPhase(state).phaseTotal
    : 0;

  for (const mep of fn.mepItems) {
    if (mep.mode === 'percentage') {
      const mepCost = structBase * (Math.max(0, mep.percentOfStructural) / 100);
      if (mepCost > 0) {
        items.push(
          makeItem(
            `fin-mep-${mep.id}`,
            'mep_systems',
            'finishes',
            `${mep.label || 'MEP System Allowance'} (${mep.percentOfStructural}% of Structure)`,
            'Finishes & MEP',
            1,
            'lump sum',
            mepCost,
            0,
            overrides,
            true,
            `Based on ${Math.round(structBase).toLocaleString('en-US')} structural cost`
          )
        );
      }
    } else if (mep.quantity > 0) {
      const rate = resolveMEPPresetRate(mep.presetKey, mep.customUnitRate, pb);
      items.push(
        makeItem(
          `fin-mep-${mep.id}`,
          'mep_systems',
          'finishes',
          mep.label || 'MEP Item',
          'Finishes & MEP',
          mep.quantity,
          mep.unit || 'units',
          rate,
          0,
          overrides,
          mep.unit !== 'm',
          undefined
        )
      );
    }
  }

  appendMiscItems(items, fn.miscItems, 'finishes', overrides);

  const totalPaintDrumsDisplay =
    Math.ceil(totalPrimerDrums * (1 + standards.wastagePaintCeilingPct / 100)) +
    Math.ceil((intDrums + extDrums + ceilDrums) * (1 + standards.wastagePaintCeilingPct / 100));

  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborCost = materialSubtotal * (pb.laborPctFinishes / 100);

  return {
    phaseId: 'finishes',
    title: 'Finishes, Openings & MEP',
    engineeringMetrics: [
      { label: 'Plaster Area', value: `${totalPlasterArea.toFixed(0)} m²` },
      { label: 'Tiling Area', value: `${(floorTileArea + wallTileArea + skirtingArea).toFixed(0)} m²` },
      { label: 'Ceiling Area', value: `${totalCeilingArea.toFixed(0)} m²` },
      {
        label: 'Paint Drums',
        value: `${totalPaintDrumsDisplay}×20L${totalGallons4L + glossTins4L > 0 ? ` + ${totalGallons4L + glossTins4L}×4L` : ''}`,
      },
    ],
    items,
    materialSubtotal,
    laborPercent: pb.laborPctFinishes,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

export function calculateCustomPhase(custom: CustomPhase, state: AppState): PhaseEstimate {
  const items: MaterialLineItem[] = [];
  appendMiscItems(items, custom.items, custom.id, state.overrides);

  const materialSubtotal = items.reduce((acc, it) => acc + it.totalCost, 0);
  const laborPct = Math.max(0, custom.laborPercent || 0);
  const laborCost = materialSubtotal * (laborPct / 100);

  return {
    phaseId: custom.id,
    title: custom.title || 'Custom Scope',
    isCustom: true,
    engineeringMetrics: [
      { label: 'Line Items', value: `${custom.items.length}` },
      { label: 'Labor %', value: `${laborPct}%` },
    ],
    items,
    materialSubtotal,
    laborPercent: laborPct,
    laborCost,
    phaseTotal: materialSubtotal + laborCost,
  };
}

function resolveConsolidatedPriceBookField(item: MaterialLineItem): keyof PriceBook | undefined {
  switch (item.key) {
    case 'cement':
      return 'cementBag50kg';
    case 'site_clearance':
      return 'siteClearancePerM2';
    case 'excavation':
      return 'excavationPerM3';
    case 'hardcore':
      return 'hardcorePerM3';
    case 'anti_termite':
      return 'antiTermitePerLiter';
    case 'dpm_roll':
      return 'dpmRoll100m2';
    case 'brc_mesh':
      return 'brcMeshPerM2';
    case 'block_9':
      return item.id === 'wal-b9-sol' ? 'block9InchSolid' : 'block9Inch';
    case 'block_6':
      return 'block6Inch';
    case 'block_5':
      return 'block5Inch';
    case 'brick':
      return 'brickUnit';
    case 'iron_y20':
      return 'ironY20';
    case 'iron_y16':
      return 'ironY16';
    case 'iron_y12':
      return 'ironY12';
    case 'iron_y10':
      return 'ironY10';
    case 'iron_y8':
      return 'ironY8';
    case 'binding_wire':
      return item.id === 'fin-pop-wire' ? 'galvBindingWireKg' : 'bindingWirePerKg';
    case 'timber_2x6':
      return 'timber2x6';
    case 'timber_2x4':
      return 'timber2x4';
    case 'timber_2x3':
      return 'timber2x3';
    case 'timber_2x2':
      return 'timber2x2';
    case 'formwork_board':
      return 'marineBoardSheet';
    case 'prop_unit':
      return 'propUnitRate';
    case 'steel_truss':
      return 'steelTruss6m';
    case 'steel_purlin':
      return 'steelPurlin6m';
    case 'steel_channel':
      return 'steelCeilingChannel3m';
    case 'ridge_cap':
      return 'ridgeCapUnit';
    case 'valley_gutter':
      return 'valleyGutter3m';
    case 'roof_flashing':
      return 'flashing3m';
    case 'fascia_board':
      return 'fasciaBoard36m';
    case 'roofing_nails':
      return 'roofingNailsKg';
    case 'floor_tiles':
      return item.id === 'fin-skirt' ? 'skirtingTileM2' : 'floorTileCarton';
    case 'wall_tiles':
      return 'wallTileCarton';
    case 'tile_adhesive':
      return 'tileAdhesiveBag';
    case 'white_grout':
      return 'whiteCementGroutKg';
    case 'pop_fibre':
      return 'popFibreRoll';
    case 'paint_primer':
      return 'paintPrimerDrum20L';
    case 'paint_drum':
      if (item.id === 'fin-paint-int') return 'interiorPaintDrum20L';
      if (item.id === 'fin-paint-ext') return 'exteriorPaintDrum20L';
      if (item.id === 'fin-paint-ceil') return 'ceilingPaintDrum20L';
      return 'paintDrum20L';
    case 'paint_gallon':
      return item.id === 'fin-paint-gloss' ? 'glossOilPaint4L' : 'paintGallon4L';
    case 'ceiling_unit':
      if (item.id === 'fin-pop-bag') return 'popPlasterBag';
      if (item.id === 'fin-pvc-pan') return 'pvcAcousticPanel';
      if (item.id === 'fin-pvc-corn') return 'pvcCornice3m';
      if (item.id === 'fin-gyp-board') return 'gypsumBoardSheet';
      if (item.id === 'fin-gyp-ang') return 'wallAngle3m';
      return undefined;
    case 'custom_misc':
      return item.id === 'fin-granite-step' ? 'graniteStepM2' : undefined;
    default:
      return undefined;
  }
}

const TRADE_LABELS: Record<LaborTradeKey, string> = {
  masonry: 'Masonry, Concreting & Earthworks',
  carpentry_formwork: 'Carpentry & Formwork',
  iron_bending: 'Iron Bending & Steel Fixing',
  roofing: 'Roofing Carpentry & Cladding',
  plastering: 'Plastering & Floor Screeding',
  tiling: 'Tiling & Stonework',
  painting: 'Painting & Decorating',
  electrical: 'Electrical Installation (MEP)',
  plumbing: 'Plumbing & Sanitary (MEP)',
  ceilings_joinery_other: 'Ceilings, Doors, Windows & Special Works',
};

const TRADE_ORDER: LaborTradeKey[] = [
  'masonry',
  'carpentry_formwork',
  'iron_bending',
  'roofing',
  'plastering',
  'tiling',
  'painting',
  'electrical',
  'plumbing',
  'ceilings_joinery_other',
];

function classifyItemTradeWeights(
  item: MaterialLineItem,
  phase: PhaseEstimate,
  state: AppState
): Array<{ trade: LaborTradeKey; weight: number }> {
  if (item.key === 'mep_systems') {
    const mepId = item.id.replace(/^fin-mep-/, '');
    const mepRow = state.finishes.mepItems.find((m) => m.id === mepId);
    if (mepRow) {
      if (mepRow.mode === 'percentage' || mepRow.mepCategory === 'allowance') {
        return [
          { trade: 'electrical', weight: 0.5 },
          { trade: 'plumbing', weight: 0.5 },
        ];
      }
      if (['conduit', 'cables', 'db_power', 'fittings'].includes(mepRow.mepCategory)) {
        return [{ trade: 'electrical', weight: 1 }];
      }
      if (['water_supply', 'drainage', 'sanitary', 'septic'].includes(mepRow.mepCategory)) {
        return [{ trade: 'plumbing', weight: 1 }];
      }
    }
    if (/conduit|cable|db|light|socket|electrical/i.test(item.name)) {
      return [{ trade: 'electrical', weight: 1 }];
    }
    return [{ trade: 'plumbing', weight: 1 }];
  }

  if (phase.phaseId === 'roof') {
    return [{ trade: 'roofing', weight: 1 }];
  }

  if (
    item.key === 'iron_y20' ||
    item.key === 'iron_y16' ||
    item.key === 'iron_y12' ||
    item.key === 'iron_y10' ||
    item.key === 'iron_y8' ||
    item.key === 'brc_mesh' ||
    (item.key === 'binding_wire' && item.id !== 'fin-pop-wire') ||
    (item.key === 'steel_truss' && phase.phaseId === 'frame')
  ) {
    return [{ trade: 'iron_bending', weight: 1 }];
  }

  if (
    item.key === 'formwork_board' ||
    item.key === 'timber_2x6' ||
    item.key === 'timber_2x4' ||
    item.key === 'timber_2x3' ||
    item.key === 'timber_2x2' ||
    item.key === 'prop_unit'
  ) {
    return [{ trade: 'carpentry_formwork', weight: 1 }];
  }

  if (item.id.startsWith('fin-pl-') || item.id.startsWith('fin-sc-')) {
    return [{ trade: 'plastering', weight: 1 }];
  }

  if (
    item.key === 'floor_tiles' ||
    item.key === 'wall_tiles' ||
    item.key === 'tile_adhesive' ||
    item.key === 'white_grout' ||
    item.id === 'fin-granite-step'
  ) {
    return [{ trade: 'tiling', weight: 1 }];
  }

  if (item.key === 'paint_primer' || item.key === 'paint_drum' || item.key === 'paint_gallon') {
    return [{ trade: 'painting', weight: 1 }];
  }

  if (
    item.key === 'ceiling_unit' ||
    item.key === 'pop_fibre' ||
    item.id === 'fin-pop-wire' ||
    item.key === 'steel_channel' ||
    item.key === 'doors_windows' ||
    phase.isCustom ||
    item.key === 'custom_misc' ||
    item.key === 'sundries'
  ) {
    return [{ trade: 'ceilings_joinery_other', weight: 1 }];
  }

  return [{ trade: 'masonry', weight: 1 }];
}

export function calculateMasterBOQ(state: AppState): MasterBOQ {
  const showFrame = isFramePhaseVisible(state.setup);
  const inc = state.includedPhases;
  const foundation = calculateFoundationPhase(state);
  const frame = showFrame ? calculateFramePhase(state) : null;
  const walls = calculateWallsPhase(state);
  const roof = calculateRoofPhase(state);

  const structTotal =
    (inc.foundation !== false ? foundation.phaseTotal : 0) +
    (frame && inc.frame !== false ? frame.phaseTotal : 0) +
    (inc.walls !== false ? walls.phaseTotal : 0) +
    (inc.roof !== false ? roof.phaseTotal : 0);

  const finishes = calculateFinishesPhase(state, structTotal);
  const customEstimates = state.customPhases.map((cp) => calculateCustomPhase(cp, state));

  const allPhases: PhaseEstimate[] = [
    foundation,
    ...(frame ? [frame] : []),
    walls,
    roof,
    finishes,
    ...customEstimates,
  ];

  const phases = allPhases.filter((p) => inc[p.phaseId] !== false);

  const map = new Map<string, ConsolidatedMaterialRow>();
  let baseMaterialCost = 0;

  const tradeAcc = new Map<LaborTradeKey, { materialBaseCost: number; laborCost: number }>();
  for (const t of TRADE_ORDER) {
    tradeAcc.set(t, { materialBaseCost: 0, laborCost: 0 });
  }

  const DISTINCT_KEYS = new Set<MaterialKey>([
    'custom_misc',
    'doors_windows',
    'mep_systems',
    'ceiling_unit',
    'paint_drum',
    'paint_gallon',
    'sundries',
  ]);

  for (const phase of phases) {
    for (const item of phase.items) {
      const effectiveBaseQty = Math.min(item.totalQuantity, item.baseQuantity);
      baseMaterialCost += effectiveBaseQty * item.unitRate;

      const itemLaborShare =
        phase.materialSubtotal > 0 ? (item.totalCost / phase.materialSubtotal) * phase.laborCost : 0;
      const tradeWeights = classifyItemTradeWeights(item, phase, state);
      for (const tw of tradeWeights) {
        const entry = tradeAcc.get(tw.trade);
        if (entry) {
          entry.materialBaseCost += item.totalCost * tw.weight;
          entry.laborCost += itemLaborShare * tw.weight;
        }
      }

      let mapKey: string;
      if (item.key === 'block_9' && item.id === 'wal-b9-sol') {
        mapKey = `block_9_solid__${item.unit}`;
      } else if (item.key === 'binding_wire' && item.id === 'fin-pop-wire') {
        mapKey = `galv_wire__${item.unit}`;
      } else if (item.key === 'floor_tiles' && item.id === 'fin-skirt') {
        mapKey = `skirting_tile__${item.unit}`;
      } else if (DISTINCT_KEYS.has(item.key)) {
        mapKey = `${item.key}__${item.name.trim().toLowerCase()}__${item.unit}`;
      } else {
        mapKey = `${item.key}__${item.unit}`;
      }

      const existing = map.get(mapKey);
      if (existing) {
        existing.totalQuantity =
          Math.round((existing.totalQuantity + item.totalQuantity) * 100) / 100;
        existing.totalCost += item.totalCost;
        existing.avgUnitRate =
          existing.totalQuantity > 0 ? existing.totalCost / existing.totalQuantity : item.unitRate;
        existing.itemIds.push(item.id);
      } else {
        let cleanName = item.name;
        const barLen = state.standards.rebarStandardLengthM;
        if (item.key === 'cement')
          cleanName = `Portland Cement (${state.standards.cementBagWeightKg}kg Bags)`;
        if (item.key === 'sharp_sand') cleanName = 'Sharp Sand (Total)';
        if (item.key === 'plaster_sand') cleanName = 'Plaster / Soft Sand';
        if (item.key === 'granite') cleanName = 'Granite / Chippings (Total)';
        if (item.key === 'block_9' && item.id !== 'wal-b9-sol')
          cleanName = '9" Hollow Sandcrete Blocks (450×225×225mm)';
        if (item.key === 'block_9' && item.id === 'wal-b9-sol')
          cleanName = '9" Solid Sandcrete Blocks';
        if (item.key === 'brick') cleanName = 'Burnt / Clay Masonry Bricks';
        if (item.key === 'iron_y20') cleanName = `Y20 High-Yield Iron Rods (${barLen}m)`;
        if (item.key === 'iron_y16') cleanName = `Y16 High-Yield Iron Rods (${barLen}m)`;
        if (item.key === 'iron_y12') cleanName = `Y12 High-Yield Iron Rods (${barLen}m)`;
        if (item.key === 'iron_y10') cleanName = `Y10 High-Yield Iron Rods (${barLen}m)`;
        if (item.key === 'iron_y8') cleanName = `Y8 Iron Rods — Links/Stirrups (${barLen}m)`;
        if (item.key === 'timber_2x6') cleanName = '2×6 Hardwood Timber Lengths';
        if (item.key === 'timber_2x4') cleanName = '2×4 Timber Lengths';
        if (item.key === 'timber_2x3') cleanName = '2×3 Timber Lengths';
        if (item.key === 'timber_2x2') cleanName = '2×2 Timber Lengths';

        map.set(mapKey, {
          mapKey,
          key: item.key,
          name: cleanName,
          category: item.category,
          totalQuantity: item.totalQuantity,
          unit: item.unit,
          avgUnitRate: item.unitRate,
          totalCost: item.totalCost,
          priceBookField: resolveConsolidatedPriceBookField(item),
          itemIds: [item.id],
        });
      }
    }
  }

  const pb = state.priceBook;
  for (const row of map.values()) {
    if (row.key === 'sharp_sand' && pb.sharpSandTripM3 > 0) {
      row.breakdownNote = `≈ ${(row.totalQuantity / pb.sharpSandTripM3).toFixed(1)} trips @ ${pb.sharpSandTripM3}m³`;
    } else if (row.key === 'plaster_sand' && pb.plasterSandTripM3 > 0) {
      row.breakdownNote = `≈ ${(row.totalQuantity / pb.plasterSandTripM3).toFixed(1)} trips @ ${pb.plasterSandTripM3}m³`;
    } else if (row.key === 'granite' && pb.graniteTripM3 > 0) {
      row.breakdownNote = `≈ ${(row.totalQuantity / pb.graniteTripM3).toFixed(1)} trips @ ${pb.graniteTripM3}m³`;
    } else if (row.key === 'hardcore') {
      row.breakdownNote = `≈ ${(row.totalQuantity / 10).toFixed(1)} tipper trips (10m³)`;
    }
  }

  const totalMaterialCost = phases.reduce((sum, p) => sum + p.materialSubtotal, 0);
  const wastageCost = Math.max(0, totalMaterialCost - baseMaterialCost);
  const totalLaborCost = phases.reduce((sum, p) => sum + p.laborCost, 0);

  const directSubtotal = totalMaterialCost + totalLaborCost;
  const preliminariesPct = Math.max(0, state.setup.preliminariesPercent || 0);
  const preliminariesCost = directSubtotal * (preliminariesPct / 100);
  const contingencyPct = Math.max(0, state.setup.contingencyPercent || 0);
  const contingencyCost = directSubtotal * (contingencyPct / 100);
  const profitPct = Math.max(0, state.setup.profitPercent || 0);
  const profitCost = (directSubtotal + preliminariesCost + contingencyCost) * (profitPct / 100);
  const grandTotal = directSubtotal + preliminariesCost + contingencyCost + profitCost;

  const tradeLaborBreakdown: TradeLaborRow[] = TRADE_ORDER.map((trade) => {
    const acc = tradeAcc.get(trade) ?? { materialBaseCost: 0, laborCost: 0 };
    return {
      trade,
      label: TRADE_LABELS[trade],
      materialBaseCost: acc.materialBaseCost,
      laborCost: acc.laborCost,
      sharePercent: totalLaborCost > 0 ? (acc.laborCost / totalLaborCost) * 100 : 0,
    };
  }).filter((row) => row.materialBaseCost > 0 || row.laborCost > 0);

  const consolidated = Array.from(map.values());
  if (totalLaborCost > 0) {
    consolidated.push({
      mapKey: 'labor__lump_sum',
      key: 'labor',
      name: 'Total Skilled & Unskilled Artisan Labor (Active Stages)',
      category: 'Artisan Labor',
      totalQuantity: 1,
      unit: 'lump sum',
      avgUnitRate: totalLaborCost,
      totalCost: totalLaborCost,
      itemIds: [],
    });
  }

  const footprintAreaM2 = calculateFoundationFootprintM2(state);
  const grossFloorArea = footprintAreaM2 * Math.max(1, state.setup.floors);
  const costPerSqm = grossFloorArea > 0 ? grandTotal / grossFloorArea : 0;

  return {
    allPhases,
    phases,
    consolidated,
    tradeLaborBreakdown,
    baseMaterialCost,
    wastageCost,
    totalMaterialCost,
    totalLaborCost,
    preliminariesCost,
    contingencyCost,
    profitCost,
    grandTotal,
    costPerSqm,
  };
}
