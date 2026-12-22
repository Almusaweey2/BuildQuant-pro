import type {
  AppState,
  CeilingZoneRow,
  ConcreteMixRatio,
  CustomMiscItem,
  CustomPhase,
  DesignSheet,
  DesignSheetCategory,
  EngineeringStandards,
  FinishOpeningRow,
  FinishesMEPInputs,
  FoundationInputs,
  FoundationPadRow,
  FoundationPileCapRow,
  FoundationRaftRow,
  FoundationSlabRow,
  FoundationStripRow,
  FoundationWallRow,
  FrameBeamRow,
  FrameColumnRow,
  FrameInputs,
  FrameSlabRow,
  FrameStaircaseRow,
  MEPSystemRow,
  PaintingZoneRow,
  PlanFloorLevel,
  PlanOpeningItem,
  PlanReaderState,
  PlanWallItem,
  PlasterZoneRow,
  PriceBook,
  ProjectSetup,
  RoofInputs,
  RoofWing,
  SheetFinishSpecItem,
  SheetHeightMetrics,
  SheetRoofWingItem,
  SheetStructuralMemberItem,
  SiteClearanceRow,
  TilingZoneRow,
  UnifiedTakeoffPhase,
  UnifiedTakeoffRow,
  WallFloorConfig,
  WallSegmentRow,
  WallsInputs,
} from '../types/estimation';

export const uid = (prefix = 'row') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_MIX_RATIOS: ConcreteMixRatio[] = [
  { id: 'mix-1-1.5-3', label: '1:1.5:3', cementPart: 1, sandPart: 1.5, granitePart: 3, description: 'High-strength RC (M20)' },
  { id: 'mix-1-2-4', label: '1:2:4', cementPart: 1, sandPart: 2, granitePart: 4, description: 'Standard structural RC (M15)' },
  { id: 'mix-1-3-6', label: '1:3:6', cementPart: 1, sandPart: 3, granitePart: 6, description: 'Mass footings & blinding (M10)' },
  { id: 'mix-1-4-8', label: '1:4:8', cementPart: 1, sandPart: 4, granitePart: 8, description: 'Lean blinding concrete' },
];

export const DEFAULT_STANDARDS: EngineeringStandards = {
  concreteDryBulkingFactor: 1.54,
  mortarDryBulkingFactor: 1.33,
  cementDensityKgPerM3: 1440,
  cementBagWeightKg: 50,
  mixRatios: DEFAULT_MIX_RATIOS,

  blockLengthMm: 450,
  blockHeightMm: 225,
  mortarJointMm: 15,
  autoCalcBlocksPerM2: false,
  customBlocksPerM2: 10,
  blocksPerBag9Inch: 45,
  blocksPerBag6Inch: 55,
  blocksPerBag5Inch: 65,

  rebarStandardLengthM: 12,
  rebarLapHookPercent: 8,
  bindingWireKgPerBar: 0.45,

  wastageConcretePct: 5,
  wastageBlocksPct: 5,
  wastageRebarPct: 5,
  wastageTimberFormworkPct: 8,
  wastageRoofingPct: 7,
  wastageTilingPct: 10,
  wastagePaintCeilingPct: 5,
};

export const DEFAULT_PRICE_BOOK: PriceBook = {
  cementBag50kg: 8500,

  sharpSandMode: 'm3',
  sharpSandPerM3: 18000,
  sharpSandPerTrip: 110000,
  sharpSandTripM3: 6,

  plasterSandMode: 'm3',
  plasterSandPerM3: 20000,
  plasterSandPerTrip: 120000,
  plasterSandTripM3: 6,

  graniteMode: 'm3',
  granitePerM3: 38000,
  granitePerTrip: 230000,
  graniteTripM3: 6,

  siteClearancePerM2: 450,
  excavationPerM3: 4500,
  hardcorePerM3: 22000,
  antiTermitePerLiter: 8500,
  dpmRoll100m2: 65000,
  brcMeshPerM2: 4200,

  block9Inch: 750,
  block9InchSolid: 880,
  block6Inch: 600,
  block5Inch: 520,
  brickUnit: 180,

  ironY20: 28500,
  ironY16: 18500,
  ironY12: 11500,
  ironY10: 8500,
  ironY8: 5500,
  bindingWirePerKg: 2200,
  galvBindingWireKg: 2800,

  timber2x6: 6800,
  timber2x4: 4800,
  timber2x3: 3800,
  timber2x2: 2800,
  marineBoardSheet: 24000,
  propUnitRate: 2500,

  steelTruss6m: 28500,
  steelPurlin6m: 19500,
  steelCeilingChannel3m: 5500,

  roofSheetMode: 'm2',
  roofSheetPerM2: 11500,
  roofSheetPerSheet: 21000,
  roofSheetCoverageM2: 1.8,
  ridgeCapUnit: 8500,
  valleyGutter3m: 14500,
  flashing3m: 11500,
  fasciaBoard36m: 12500,
  roofingNailsKg: 3200,

  floorTileCarton: 12500,
  wallTileCarton: 11000,
  skirtingTileM2: 11000,
  graniteStepM2: 42000,
  tileAdhesiveBag: 7500,
  whiteCementGroutKg: 1800,

  popPlasterBag: 14500,
  popFibreRoll: 6500,
  pvcAcousticPanel: 16000,
  pvcCornice3m: 4500,
  wallAngle3m: 3200,
  gypsumBoardSheet: 14500,

  paintPrimerDrum20L: 36000,
  paintDrum20L: 52000,
  interiorPaintDrum20L: 52000,
  exteriorPaintDrum20L: 68000,
  ceilingPaintDrum20L: 38000,
  glossOilPaint4L: 18500,
  paintGallon4L: 12500,

  securityDoorUnit: 420000,
  flushDoorUnit: 135000,
  windowUnit: 115000,
  lockIronmongerySet: 28000,
  burglaryProofUnit: 55000,
  handrailBalustradePerM: 38000,

  conduitPackRate: 16500,
  cable1_5mmCoil: 42000,
  cable2_5mmCoil: 64000,
  cable4mmCoil: 98000,
  cable16mmPerM: 8500,
  lightPointRate: 14000,
  socketPointRate: 18500,
  dbBoardRate: 165000,
  wcUnitRate: 125000,
  washbasinRate: 65000,
  showerSetRate: 75000,
  waterHeaterRate: 95000,
  pipeRunPerM: 4500,
  drainagePipe3mRate: 9500,
  septicSoakawayRate: 850000,

  laborPctFoundation: 25,
  laborPctFrame: 28,
  laborPctWalls: 25,
  laborPctRoof: 20,
  laborPctFinishes: 30,
};

export const DEFAULT_SETUP: ProjectSetup = {
  projectName: 'New Building Project',
  clientName: '',
  projectLocation: '',
  companyName: 'BuildQuant Engineering & QS Services',
  companyTagline: 'Quantity Surveying · Civil & Building Works',
  buildingType: 'bungalow',
  floors: 1,
  structuralSystem: 'load_bearing',
  currencySymbol: '₦',
  wastagePercent: 5,
  preliminariesPercent: 0,
  contingencyPercent: 0,
  profitPercent: 0,
};

// --- Tab 2: Substructure Dynamic Factories ---
export const createSiteClearanceRow = (label = 'Building Footprint Clearance'): SiteClearanceRow => ({
  id: uid('clr'),
  label,
  areaM2: 180,
  stripDepthM: 0.15,
});

export const createStripRow = (label = 'Strip Trench'): FoundationStripRow => ({
  id: uid('strip'),
  label,
  count: 1,
  lengthM: 24,
  widthM: 0.68,
  depthM: 0.9,
  blindingThicknessM: 0.05,
  blindingMixId: 'mix-1-3-6',
  concreteThicknessM: 0.23,
  concreteMixId: 'mix-1-2-4',
  hasFootingRebar: false,
  barSize: 'Y12',
  mainBarsCount: 3,
  distSpacingMm: 200,
});

export const createPadRow = (label = 'Column Footing P1'): FoundationPadRow => ({
  id: uid('pad'),
  label,
  count: 8,
  lengthM: 1.2,
  widthM: 1.2,
  depthM: 1.5,
  blindingThicknessM: 0.05,
  blindingMixId: 'mix-1-3-6',
  concreteThicknessM: 0.35,
  concreteMixId: 'mix-1-2-4',
  bottomBarSize: 'Y16',
  bottomSpacingMm: 150,
  topMesh: false,
  topBarSize: 'Y12',
  topSpacingMm: 200,
  starterBarsPerPad: 4,
  starterBarSize: 'Y16',
  starterBarLengthM: 1.8,
});

export const createRaftRow = (label = 'Reinforced Raft Slab'): FoundationRaftRow => ({
  id: uid('raft'),
  label,
  areaM2: 140,
  excavationDepthM: 0.45,
  blindingThicknessM: 0.05,
  blindingMixId: 'mix-1-3-6',
  slabThicknessM: 0.25,
  concreteMixId: 'mix-1-2-4',
  beamGridLengthM: 64,
  beamWidthM: 0.3,
  beamDepthM: 0.6,
  bottomBarSize: 'Y12',
  bottomSpacingMm: 150,
  topBarSize: 'Y12',
  topSpacingMm: 200,
});

export const createPileCapRow = (label = 'Pile Cap PC1'): FoundationPileCapRow => ({
  id: uid('pcap'),
  label,
  count: 6,
  lengthM: 1.8,
  widthM: 0.9,
  capThicknessM: 0.6,
  excavationDepthM: 1.2,
  blindingThicknessM: 0.075,
  blindingMixId: 'mix-1-3-6',
  concreteMixId: 'mix-1-2-4',
  bottomBarSize: 'Y16',
  bottomSpacingMm: 150,
  topMat: true,
  topBarSize: 'Y12',
  topSpacingMm: 200,
  starterBarsPerCap: 6,
  starterBarSize: 'Y16',
  starterBarLengthM: 2.0,
});

export const createFoundationWallRow = (
  label = 'Substructure Blockwork'
): FoundationWallRow => ({
  id: uid('fwall'),
  label,
  lengthM: 48,
  courses: 4,
  blockSize: '9inch',
  blockKind: 'solid',
});

export const createFoundationSlabRow = (label = 'Oversite Floor Slab'): FoundationSlabRow => ({
  id: uid('fslab'),
  label,
  areaM2: 70,
  hardcoreThicknessM: 0.15,
  includeAntiTermite: true,
  antiTermiteLitersPerM2: 0.2,
  includeDPM: true,
  includeBRCMesh: false,
  oversiteThicknessM: 0.15,
  concreteMixId: 'mix-1-2-4',
});

export const DEFAULT_FOUNDATION: FoundationInputs = {
  siteClearances: [],
  stripTrenches: [],
  padFootings: [],
  raftSlabs: [],
  pileCaps: [],
  foundationWalls: [],
  floorSlabs: [],
  miscItems: [],
};

// --- Tab 3: Structural Frame Dynamic Factories ---
export const createColumnRow = (
  typeTag = 'C1',
  label = 'Main Structural Columns'
): FrameColumnRow => ({
  id: uid('col'),
  typeTag,
  label,
  materialType: 'rc',
  count: 12,
  widthM: 0.23,
  depthM: 0.23,
  heightM: 3.0,
  concreteMixId: 'mix-1-2-4',
  barsPerMember: 4,
  mainBarSize: 'Y16',
  stirrupBarSize: 'Y8',
  stirrupSpacingMm: 200,
});

export const createBeamRow = (
  typeTag = 'B1',
  beamLevel: FrameBeamRow['beamLevel'] = 'floor',
  label = 'First Floor Perimeter Beams'
): FrameBeamRow => ({
  id: uid('beam'),
  typeTag,
  beamLevel,
  label,
  count: 1,
  lengthM: 48,
  widthM: 0.23,
  depthM: 0.45,
  concreteMixId: 'mix-1-2-4',
  topBarsCount: 2,
  topBarSize: 'Y16',
  bottomBarsCount: 2,
  bottomBarSize: 'Y16',
  stirrupBarSize: 'Y8',
  stirrupSpacingMm: 200,
  includeSoffitFormwork: beamLevel !== 'ground',
});

export const createFrameSlabRow = (label = 'Suspended Slab Panel'): FrameSlabRow => ({
  id: uid('slab'),
  label,
  areaM2: 140,
  thicknessM: 0.15,
  concreteMixId: 'mix-1-2-4',
  bottomBarSize: 'Y12',
  bottomMainSpacingMm: 150,
  bottomDistSpacingMm: 200,
  topCrankedBars: true,
  topBarSize: 'Y10',
  topSpacingMm: 200,
  autoFormwork: true,
  customFormworkAreaM2: 140,
  propSpacingM2PerProp: 1.2,
});

export const createStaircaseRow = (label = 'Main Staircase'): FrameStaircaseRow => ({
  id: uid('stair'),
  label,
  flightCount: 2,
  widthM: 1.1,
  waistThicknessM: 0.15,
  riserHeightM: 0.15,
  treadDepthM: 0.28,
  stepsPerFlight: 10,
  landingAreaM2: 2.2,
  concreteMixId: 'mix-1-2-4',
  mainBarSize: 'Y12',
  mainSpacingMm: 150,
  distBarSize: 'Y10',
  distSpacingMm: 200,
});

export const DEFAULT_FRAME: FrameInputs = {
  columnGroups: [],
  beamGroups: [],
  slabGroups: [],
  staircases: [],
  miscItems: [],
};

export const createWallSegment = (
  label = 'Wall Segment',
  blockType: WallSegmentRow['blockType'] = '6inch_hollow'
): WallSegmentRow => ({
  id: uid('wseg'),
  label,
  lengthM: 20,
  heightM: 3.0,
  blockType,
  mortarMix: '1:6',
  lintelType: 'openings_only',
});

export function createDefaultWallFloor(
  index = 0,
  customLabel?: string,
  includeStarterRows = false
): WallFloorConfig {
  const labels = ['Ground Floor', 'First Floor', 'Second Floor', 'Penthouse', 'Fence & Gatehouse'];
  return {
    id: uid(`floor-${index}`),
    label: customLabel ?? labels[index] ?? `Level / Zone ${index + 1}`,
    segments: includeStarterRows
      ? [
          {
            id: uid('wseg-ext'),
            label: 'External Perimeter Walls',
            lengthM: 48,
            heightM: 3.0,
            blockType: '9inch_hollow',
            mortarMix: '1:6',
            lintelType: 'openings_only',
          },
          {
            id: uid('wseg-int'),
            label: 'Internal Room Partitions',
            lengthM: 34,
            heightM: 3.0,
            blockType: '6inch_hollow',
            mortarMix: '1:6',
            lintelType: 'openings_only',
          },
        ]
      : [],
    openings: includeStarterRows
      ? [
          {
            id: uid('op-d1'),
            tag: 'D1',
            kind: 'door',
            label: 'External / Security Doors',
            widthM: 1.2,
            heightM: 2.1,
            count: 2,
          },
          {
            id: uid('op-d2'),
            tag: 'D2',
            kind: 'door',
            label: 'Internal Room Doors',
            widthM: 0.9,
            heightM: 2.1,
            count: 7,
          },
          {
            id: uid('op-w1'),
            tag: 'W1',
            kind: 'window',
            label: 'Standard Windows',
            widthM: 1.2,
            heightM: 1.2,
            count: 10,
          },
          {
            id: uid('op-w2'),
            tag: 'W2',
            kind: 'window',
            label: 'Toilet / Utility Windows',
            widthM: 0.6,
            heightM: 0.6,
            count: 3,
          },
        ]
      : [],
  };
}

export const DEFAULT_WALLS: WallsInputs = {
  floors: [],
  miscItems: [],
};

export function createDefaultRoofWing(index = 0): RoofWing {
  const names = ['Main Roof', 'Front Porch', 'Rear Veranda', 'Carport / Wing'];
  return {
    id: uid(`wing-${index}`),
    label: names[index] ?? `Roof Wing ${index + 1}`,
    roofShape: index === 0 ? 'hip' : 'gable',
    spanM: index === 0 ? 10.0 : 3.5,
    lengthM: index === 0 ? 14.0 : 4.5,
    overhangM: 0.6,
    pitchMode: 'degrees',
    pitchDegrees: 25,
    riseOver12: 5.6,
    trussSpacingM: 1.2,
    purlinSpacingM: 0.9,
    trussMaterial: 'timber',
    marketLengthM: 3.6,
    tieBeamSize: '2x6',
    rafterSize: '2x4',
    kingPostSize: '2x4',
    strutSize: '2x3',
    wallPlateSize: '2x4',
    purlinSize: '2x3',
    sheetType: 'longspan_alu',
    sheetEffectiveWidthM: 0.85,
    sheetStandardLengthM: 3.6,
    sheetEndOverlapM: 0.15,
    valleyLengthM: index === 0 ? 0 : 3.5,
    flashingLengthM: 0,
  };
}

export const DEFAULT_ROOF: RoofInputs = {
  wings: [],
  miscItems: [],
};

export const createPlasterZone = (
  label = 'Plastering Zone',
  surfaceKind: PlasterZoneRow['surfaceKind'] = 'custom'
): PlasterZoneRow => ({
  id: uid('plz'),
  label,
  surfaceKind,
  autoPullFromWalls: surfaceKind !== 'custom',
  includeSoffits: surfaceKind === 'soffit',
  customAreaM2: surfaceKind === 'custom' ? 60 : 0,
  thicknessMm: surfaceKind === 'external_wall' ? 18 : 15,
  cementRatio: 1,
  sandRatio: surfaceKind === 'external_wall' ? 4 : 5,
});

export const createTilingZone = (
  label = 'Room Tiling',
  kind: TilingZoneRow['kind'] = 'floor'
): TilingZoneRow => {
  const tileWidthMm = kind === 'wall' ? 300 : kind === 'skirting' ? 600 : 600;
  const tileLengthMm = kind === 'wall' ? 600 : kind === 'skirting' ? 100 : 600;
  const piecesPerCarton = kind === 'wall' ? 8 : kind === 'skirting' ? 12 : 4;
  const cov = Number(((tileWidthMm / 1000) * (tileLengthMm / 1000) * piecesPerCarton).toFixed(2));
  return {
    id: uid('til'),
    label,
    kind,
    areaM2: kind === 'floor' ? 25 : kind === 'wall' ? 18 : 8,
    tileWidthMm,
    tileLengthMm,
    piecesPerCarton,
    cartonCoverageM2: cov || 1.44,
    screedThicknessMm: kind === 'floor' ? 30 : 0,
    includeGrout: true,
  };
};

export const createCeilingZone = (
  label = 'Ceiling Area',
  ceilingType: CeilingZoneRow['ceilingType'] = 'pop'
): CeilingZoneRow => ({
  id: uid('ceil'),
  label,
  areaM2: 35,
  ceilingType,
  frameType: ceilingType === 'gypsum_acoustic' ? 'steel_channel' : 'timber_2x2',
});

export const createFinishOpening = (
  label = 'Door / Window',
  presetKey: FinishOpeningRow['presetKey'] = 'flush_door'
): FinishOpeningRow => ({
  id: uid('fop'),
  label,
  presetKey,
  count: presetKey === 'stair_handrail' || presetKey === 'balcony_balustrade' ? 10 : 1,
  unit: presetKey === 'stair_handrail' || presetKey === 'balcony_balustrade' ? 'm' : presetKey === 'lock_ironmongery' ? 'sets' : 'units',
  customUnitRate: 135000,
});

export const createPaintingZone = (
  label = 'Painting Area',
  paintType: PaintingZoneRow['paintType'] = 'interior_emulsion'
): PaintingZoneRow => ({
  id: uid('pnt'),
  label,
  paintType,
  autoPullSource:
    paintType === 'interior_emulsion'
      ? 'internal_walls'
      : paintType === 'exterior_weathershield'
      ? 'external_walls'
      : paintType === 'ceiling_paint'
      ? 'ceiling_only'
      : 'none',
  customAreaM2: paintType === 'gloss_oil' ? 35 : 0,
  primerCoats: 1,
  finishCoats: 2,
  coverageM2PerLiter: paintType === 'gloss_oil' ? 10 : 11,
});

export const createMEPItem = (
  label = 'Custom MEP Item',
  mepCategory: MEPSystemRow['mepCategory'] = 'fittings',
  presetKey: MEPSystemRow['presetKey'] = 'custom',
  unit = 'units'
): MEPSystemRow => ({
  id: uid('mep'),
  label,
  mode: mepCategory === 'allowance' ? 'percentage' : 'itemized',
  mepCategory,
  percentOfStructural: 14,
  presetKey,
  quantity: 1,
  unit,
  customUnitRate: 25000,
});

export const DEFAULT_FINISHES: FinishesMEPInputs = {
  plasterZones: [],
  tilingZones: [],
  ceilingZones: [],
  openingItems: [],
  paintingZones: [],
  mepItems: [],
  miscItems: [],
};

export const createMiscItem = (
  label = 'Custom Site Item',
  quantity = 1,
  unit = 'lump sum',
  unitRate = 50000,
  category: CustomMiscItem['category'] = 'Site & External Works'
): CustomMiscItem => ({
  id: uid('misc'),
  label,
  category,
  quantity,
  unit,
  unitRate,
});

export const createCustomPhase = (title = 'External Works & Site Services'): CustomPhase => ({
  id: `custom-${Date.now().toString(36)}` as `custom-${string}`,
  title,
  description: 'Custom scope items such as soakaway, borehole, fencing, or paving.',
  laborPercent: 20,
  items: [],
});

export const createPlanWallItem = (
  label = 'Wall Segment',
  wallRole: PlanWallItem['wallRole'] = 'external',
  wallHeightM = 3.0
): PlanWallItem => ({
  id: uid('pwall'),
  label,
  rawReadText: 'Manual entry',
  lengthM: 4.0,
  heightM: wallHeightM,
  wallRole,
  blockGuess: wallRole === 'external' ? '9inch_hollow' : '6inch_hollow',
  isUnclearOrEstimated: false,
  note: '',
});

export const createPlanOpeningItem = (
  kind: PlanOpeningItem['kind'] = 'door',
  tag = 'D1'
): PlanOpeningItem => ({
  id: uid('pop'),
  tag,
  kind,
  label:
    kind === 'door'
      ? 'Internal / External Door'
      : kind === 'window'
      ? 'Window Opening'
      : kind === 'arch'
      ? 'Masonry Archway'
      : 'Curtain Wall',
  rawReadText: kind === 'door' ? '900×2100mm' : '1200×1200mm',
  widthM: kind === 'door' ? 0.9 : kind === 'window' ? 1.2 : 1.8,
  heightM: kind === 'door' ? 2.1 : kind === 'window' ? 1.2 : 2.2,
  count: 1,
  isUnclearOrEstimated: false,
  note: '',
});

export const EMPTY_SHEET_HEIGHTS: SheetHeightMetrics = {
  floorToFloorHeightM: null,
  clearWallHeightM: null,
  slabThicknessM: null,
  foundationDepthM: null,
  substructureWallHeightM: null,
  roofPitchDeg: null,
  roofRiseM: null,
  parapetOrGableHeightM: null,
  notes: '',
};

export const createSheetRoofWing = (
  label = 'Main Roof Wing'
): SheetRoofWingItem => ({
  id: uid('srwing'),
  label,
  roofShape: 'gable',
  spanM: 10.0,
  lengthM: 14.0,
  overhangM: 0.6,
  pitchDegrees: 25,
  sheetTypeGuess: 'longspan_alu',
  isUnclearOrEstimated: false,
  note: '',
});

export const createSheetStructuralMember = (
  memberType: SheetStructuralMemberItem['memberType'] = 'column',
  tag = 'C1'
): SheetStructuralMemberItem => ({
  id: uid('ssm'),
  memberType,
  tag,
  label:
    memberType === 'pad_footing'
      ? 'Column Pad Base'
      : memberType === 'strip_footing'
      ? 'Strip Footing Detail'
      : memberType === 'raft'
      ? 'Raft Foundation Beam/Slab'
      : memberType === 'beam'
      ? 'Structural RC Beam'
      : memberType === 'slab'
      ? 'Suspended RC Slab'
      : memberType === 'lintel'
      ? 'RC Lintel Detail'
      : 'RC Column',
  scopeTag: memberType === 'pad_footing' || memberType === 'strip_footing' || memberType === 'raft' ? 'Substructure' : 'Ground Floor',
  count: memberType === 'slab' ? 1 : 8,
  lengthM: memberType === 'pad_footing' ? 1.2 : memberType === 'beam' ? 24 : 0.23,
  widthM: memberType === 'pad_footing' ? 1.2 : memberType === 'strip_footing' ? 0.68 : 0.23,
  depthOrThicknessM:
    memberType === 'pad_footing'
      ? 0.35
      : memberType === 'slab'
      ? 0.15
      : memberType === 'beam'
      ? 0.45
      : 3.0,
  rebarSummary: memberType === 'slab' ? 'Y12@150 B/W' : '4Y16 + Y8@200',
  mainBarSize: memberType === 'slab' ? 'Y12' : 'Y16',
  barsCount: 4,
  stirrupBarSize: 'Y8',
  stirrupSpacingMm: 200,
  concreteMixLabel: '1:2:4',
  isUnclearOrEstimated: false,
  note: '',
});

export const createSheetFinishSpec = (
  finishTarget: SheetFinishSpecItem['finishTarget'] = 'floor_tile',
  areaScopeTag = 'Ground Floor'
): SheetFinishSpecItem => ({
  id: uid('sfin'),
  finishTarget,
  areaScopeTag,
  label:
    finishTarget === 'floor_tile'
      ? '600×600 Porcelain Floor Tiles'
      : finishTarget === 'wall_tile'
      ? '300×600 Wet Area Wall Tiles'
      : finishTarget === 'ceiling'
      ? 'Cast POP Ceiling Finish'
      : finishTarget === 'plaster'
      ? '15mm Sand-Cement Plaster (1:5)'
      : 'Silk Emulsion Paint (1+2 Coats)',
  specSummary:
    finishTarget === 'floor_tile'
      ? '600×600mm Matt Porcelain'
      : finishTarget === 'wall_tile'
      ? '300×600mm Ceramic Wall'
      : finishTarget === 'ceiling'
      ? 'Cast POP + Fibre'
      : finishTarget === 'plaster'
      ? '15mm 1:5 Mix'
      : 'Emulsion / Weather-shield',
  areaM2: null,
  isUnclearOrEstimated: false,
  note: '',
});

export const createDesignSheet = (
  title = 'Ground Floor Plan',
  category: DesignSheetCategory = 'floor_plan',
  scopeTag = 'Ground Floor',
  sheetCode = 'A-101',
  wallHeightM = 3.0
): DesignSheet => ({
  id: uid('sheet'),
  sheetCode,
  title,
  category,
  scopeTag,
  wallHeightM,
  selectedForScan: true,
  detectedUnit: 'unknown',
  unitConfidence: 'medium',
  unitConfidenceReason: 'Pending automatic sheet scan.',
  unitOverride: 'auto',
  appliedScaleFactor: 1,
  warnings: [],
  extractionStatus: 'idle',
  walls: [],
  openings: [],
  heights: { ...EMPTY_SHEET_HEIGHTS },
  roofWings: [],
  structuralMembers: [],
  finishesSpecs: [],
});

export const createUnifiedTakeoffRow = (
  phase: UnifiedTakeoffPhase = 'walls',
  scopeTag = 'Ground Floor'
): UnifiedTakeoffRow => ({
  id: uid('utr'),
  phase,
  subType:
    phase === 'foundation'
      ? 'strip_footing'
      : phase === 'frame'
      ? 'column'
      : phase === 'openings'
      ? 'opening'
      : phase === 'roof'
      ? 'roof_wing'
      : phase === 'finishes'
      ? 'finish_zone'
      : 'wall_run',
  scopeTag,
  tag: phase === 'openings' ? 'D1' : phase === 'frame' ? 'C1' : '—',
  label: 'Custom Takeoff Item',
  roleOrKind:
    phase === 'walls'
      ? 'internal'
      : phase === 'openings'
      ? 'door'
      : phase === 'roof'
      ? 'gable'
      : phase === 'foundation'
      ? 'strip_footing'
      : phase === 'frame'
      ? 'column'
      : 'floor_tile',
  specLabel: phase === 'walls' ? '6" Hollow' : 'Standard',
  lengthM: 4.0,
  widthM: phase === 'openings' || phase === 'roof' || phase === 'foundation' ? 0.9 : 0.23,
  heightOrDepthM: phase === 'walls' ? 3.0 : phase === 'openings' ? 2.1 : 0.9,
  areaM2: 0,
  count: 1,
  sourceSheets: ['Manual Entry'],
  provenanceNote: 'Added manually in Unified Takeoff',
  status: 'verified',
  included: true,
  isUserEdited: true,
});

export const createPlanFloorLevel = (
  levelTag = 'Ground Floor',
  levelKind: PlanFloorLevel['levelKind'] = 'floor',
  wallHeightM = 3.0
): PlanFloorLevel => ({
  id: uid('plvl'),
  levelTag,
  levelKind,
  wallHeightM,
  warnings: [],
  extractionStatus: 'idle',
  walls: [],
  openings: [],
});

export const DEFAULT_PLAN_READER: PlanReaderState = {
  sheets: [createDesignSheet('Ground Floor Plan', 'floor_plan', 'Ground Floor', 'A-101', 3.0)],
  unifiedTakeoff: [],
  reconciliationIssues: [],
  applyTargetMode: 'replace_synced',
  syncOptions: {
    updateWalls: true,
    updateFoundation: true,
    updateFrameSlabs: true,
    updateRoof: true,
    updateFinishes: true,
  },
};

export const DEFAULT_APP_STATE: AppState = {
  unitSystem: 'm',
  activePhase: 'setup',
  includedPhases: {
    foundation: true,
    frame: true,
    walls: true,
    roof: true,
    finishes: true,
  },
  setup: DEFAULT_SETUP,
  standards: DEFAULT_STANDARDS,
  planReader: DEFAULT_PLAN_READER,
  foundation: DEFAULT_FOUNDATION,
  frame: DEFAULT_FRAME,
  walls: DEFAULT_WALLS,
  roof: DEFAULT_ROOF,
  finishes: DEFAULT_FINISHES,
  customPhases: [],
  overrides: {},
  supplierNotes: {},
  priceBook: DEFAULT_PRICE_BOOK,
};

export function createBlankAppState(
  currentPriceBook: PriceBook = DEFAULT_PRICE_BOOK,
  currentStandards: EngineeringStandards = DEFAULT_STANDARDS,
  unitSystem: AppState['unitSystem'] = 'm'
): AppState {
  const base = JSON.parse(JSON.stringify(DEFAULT_APP_STATE)) as AppState;
  base.unitSystem = unitSystem;
  base.priceBook = { ...currentPriceBook };
  base.standards = JSON.parse(JSON.stringify(currentStandards)) as EngineeringStandards;
  return base;
}

function populateSampleBuildingData(base: AppState): AppState {
  base.foundation = {
    siteClearances: [
      {
        id: uid('clr'),
        label: 'Site Clearance & Topsoil Stripping (incl. 1.5m Apron)',
        areaM2: 185,
        stripDepthM: 0.15,
      },
    ],
    stripTrenches: [
      {
        id: uid('strip'),
        label: 'Main Building Strip Trench',
        count: 1,
        lengthM: 64,
        widthM: 0.68,
        depthM: 0.9,
        blindingThicknessM: 0.05,
        blindingMixId: 'mix-1-3-6',
        concreteThicknessM: 0.23,
        concreteMixId: 'mix-1-2-4',
        hasFootingRebar: false,
        barSize: 'Y12',
        mainBarsCount: 3,
        distSpacingMm: 200,
      },
      {
        id: uid('strip'),
        label: 'Front Porch / Veranda Strip',
        count: 1,
        lengthM: 12,
        widthM: 0.6,
        depthM: 0.75,
        blindingThicknessM: 0.05,
        blindingMixId: 'mix-1-3-6',
        concreteThicknessM: 0.2,
        concreteMixId: 'mix-1-2-4',
        hasFootingRebar: false,
        barSize: 'Y12',
        mainBarsCount: 3,
        distSpacingMm: 200,
      },
    ],
    padFootings: [],
    raftSlabs: [],
    pileCaps: [],
    foundationWalls: [
      {
        id: uid('fwall'),
        label: 'Substructure Wall (4 Courses Above Footing)',
        lengthM: 76,
        courses: 4,
        blockSize: '9inch',
        blockKind: 'solid',
      },
    ],
    floorSlabs: [
      {
        id: uid('fslab'),
        label: 'Main German Floor, Hardcore, DPM & Anti-Termite',
        areaM2: 140,
        hardcoreThicknessM: 0.15,
        includeAntiTermite: true,
        antiTermiteLitersPerM2: 0.2,
        includeDPM: true,
        includeBRCMesh: false,
        oversiteThicknessM: 0.15,
        concreteMixId: 'mix-1-2-4',
      },
    ],
    miscItems: [],
  };

  base.walls = {
    floors: [createDefaultWallFloor(0, 'Ground Floor', true)],
    miscItems: [],
  };

  base.roof = {
    wings: [
      createDefaultRoofWing(0),
      {
        ...createDefaultRoofWing(1),
        id: uid('wing'),
        label: 'Front Porch',
        roofShape: 'gable',
        spanM: 3.2,
        lengthM: 4.5,
        overhangM: 0.5,
        pitchDegrees: 22,
        riseOver12: 4.8,
        valleyLengthM: 3.0,
      },
    ],
    miscItems: [],
  };

  base.finishes = {
    plasterZones: [
      createPlasterZone('Internal Wall Plastering (15mm, 1:5)', 'internal_wall'),
      createPlasterZone('External Wall Rendering (18mm, 1:4)', 'external_wall'),
      createPlasterZone('Ceiling & Beam Soffits Plaster (12mm, 1:4)', 'soffit'),
    ],
    tilingZones: [
      {
        ...createTilingZone('Living, Dining & Bedrooms (600×600 Porcelain)', 'floor'),
        areaM2: 125,
      },
      {
        ...createTilingZone('Bathrooms & Kitchen Wall Tiles (300×600)', 'wall'),
        areaM2: 48,
      },
      {
        ...createTilingZone('Tile Skirting (100mm High Perimeter)', 'skirting'),
        areaM2: 14,
      },
    ],
    ceilingZones: [
      { ...createCeilingZone('Living & Bedrooms Cast POP Ceiling', 'pop'), areaM2: 110 },
      { ...createCeilingZone('Bathrooms & Eaves Soffits (PVC Strips)', 'pvc_strips'), areaM2: 28 },
    ],
    openingItems: [
      { ...createFinishOpening('External Steel Security Doors (Complete)', 'security_door'), count: 2 },
      { ...createFinishOpening('Internal Doors (Frame + Flush/Panel Shutter)', 'flush_door'), count: 7 },
      { ...createFinishOpening('Door Locks, Hinges & Ironmongery Sets', 'lock_ironmongery'), count: 9 },
      { ...createFinishOpening('Aluminium Glazed Windows', 'window'), count: 13 },
      { ...createFinishOpening('Burglary Proof Grilles', 'burglary_proof'), count: 13 },
    ],
    paintingZones: [
      createPaintingZone('Interior Walls (Emulsion / Silk)', 'interior_emulsion'),
      createPaintingZone('Exterior Walls (Weather-Shield)', 'exterior_weathershield'),
      createPaintingZone('Ceilings (Acrylic Ceiling White)', 'ceiling_paint'),
      { ...createPaintingZone('Timber Doors, Frames & Metalwork (Gloss Oil)', 'gloss_oil'), customAreaM2: 32 },
    ],
    mepItems: [
      { ...createMEPItem('PVC Conduit Pipes, Junction Boxes & Couplers', 'conduit', 'conduit_pack', 'bundles'), quantity: 12 },
      { ...createMEPItem('1.5mm² Lighting Cable (100m Coils)', 'cables', 'cable_1_5mm', 'coils'), quantity: 5 },
      { ...createMEPItem('2.5mm² Socket Ring Cable (100m Coils)', 'cables', 'cable_2_5mm', 'coils'), quantity: 6 },
      { ...createMEPItem('Distribution Board (DB), Breakers & Earthing', 'db_power', 'db_board', 'units'), quantity: 1 },
      { ...createMEPItem('Lighting Fittings & Switches', 'fittings', 'light_point', 'pts'), quantity: 32 },
      { ...createMEPItem('Socket Outlets & AC/Cooker Units', 'fittings', 'socket_point', 'pts'), quantity: 24 },
      { ...createMEPItem('Water Supply PPR / Pressure Pipes & Fittings', 'water_supply', 'pipe_run', 'm'), quantity: 85 },
      { ...createMEPItem('Drainage PVC Pipes (110mm / 75mm — 3m Lengths)', 'drainage', 'drainage_pipe', 'lengths'), quantity: 22 },
      { ...createMEPItem('Water Closets (WCs) & Cisterns', 'sanitary', 'wc', 'units'), quantity: 4 },
      { ...createMEPItem('Washbasins & Kitchen Sinks', 'sanitary', 'washbasin', 'units'), quantity: 4 },
      { ...createMEPItem('Septic Tank, Soakaway & Inspection Chambers', 'septic', 'septic_soakaway', 'system'), quantity: 1 },
    ],
    miscItems: [],
  };

  return base;
}

export type ProjectTemplatePreset = 'bungalow_3bed' | 'duplex_4bed' | 'warehouse_hall' | 'blank';

export function createProjectFromTemplate(
  preset: ProjectTemplatePreset,
  currentPriceBook: PriceBook = DEFAULT_PRICE_BOOK,
  currentStandards: EngineeringStandards = DEFAULT_STANDARDS
): AppState {
  const base = createBlankAppState(currentPriceBook, currentStandards);

  if (preset === 'blank') {
    base.setup = {
      ...base.setup,
      projectName: 'New Custom Project',
    };
    return base;
  }

  populateSampleBuildingData(base);

  if (preset === 'bungalow_3bed') {
    base.setup = {
      ...base.setup,
      projectName: '3-Bedroom Bungalow Estimate',
      buildingType: 'bungalow',
      floors: 1,
      structuralSystem: 'load_bearing',
    };
    return base;
  }

  if (preset === 'duplex_4bed') {
    base.setup = {
      ...base.setup,
      projectName: '4-Bedroom Duplex - Bauchi',
      projectLocation: 'Bauchi',
      buildingType: 'multi_story',
      floors: 2,
      structuralSystem: 'rc_frame',
      preliminariesPercent: 4,
      contingencyPercent: 5,
      profitPercent: 8,
    };
    base.foundation.padFootings = [createPadRow('Column Footing P1 (1.5×1.5m)')];
    base.foundation.padFootings[0].count = 16;
    base.foundation.padFootings[0].lengthM = 1.5;
    base.foundation.padFootings[0].widthM = 1.5;
    base.frame = {
      columnGroups: [
        createColumnRow('C1', 'Corner & Perimeter Columns (225×225)'),
        { ...createColumnRow('C2', 'Internal Spine Columns (225×300)'), count: 4, depthM: 0.3, barsPerMember: 6 },
      ],
      beamGroups: [
        { ...createBeamRow('B1', 'floor', 'First Floor Perimeter & Spine Beams'), lengthM: 76 },
        { ...createBeamRow('RB1', 'roof', 'Roof Ring / Tie Beams'), depthM: 0.3, topBarSize: 'Y12', bottomBarSize: 'Y12', includeSoffitFormwork: false },
      ],
      slabGroups: [createFrameSlabRow('First Floor Suspended Decking')],
      staircases: [createStaircaseRow('Main RC Staircase (Half-Turn)')],
      miscItems: [],
    };
    base.walls.floors = [
      createDefaultWallFloor(0, 'Ground Floor', true),
      createDefaultWallFloor(1, 'First Floor', true),
    ];
    return base;
  }

  if (preset === 'warehouse_hall') {
    base.setup = {
      ...base.setup,
      projectName: 'Commercial Warehouse Hall',
      buildingType: 'commercial',
      floors: 1,
      structuralSystem: 'rc_frame',
      preliminariesPercent: 5,
      contingencyPercent: 5,
      profitPercent: 10,
    };
    base.foundation.floorSlabs[0].areaM2 = 450;
    base.foundation.floorSlabs[0].oversiteThicknessM = 0.2;
    base.foundation.floorSlabs[0].includeBRCMesh = true;
    base.foundation.padFootings = [createPadRow('Portal Column Pad Bases')];
    base.foundation.padFootings[0].count = 14;
    base.frame = {
      columnGroups: [{ ...createColumnRow('C1', 'Portal Columns (225×300)'), count: 14, depthM: 0.3, heightM: 5.5 }],
      beamGroups: [{ ...createBeamRow('RB1', 'roof', 'Eaves Tie Beams'), lengthM: 90, depthM: 0.35 }],
      slabGroups: [],
      staircases: [],
      miscItems: [],
    };
    base.roof.wings = [
      {
        ...createDefaultRoofWing(0),
        label: 'Main Warehouse Span',
        roofShape: 'gable',
        spanM: 15,
        lengthM: 30,
        pitchDegrees: 15,
        trussMaterial: 'steel',
        marketLengthM: 6.0,
        tieBeamSize: 'steel_truss',
        rafterSize: 'steel_truss',
        kingPostSize: 'steel_truss',
        strutSize: 'steel_truss',
        wallPlateSize: 'steel_truss',
        purlinSize: 'steel_purlin',
      },
    ];
    return base;
  }

  return base;
}
