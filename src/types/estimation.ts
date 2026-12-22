export type UnitSystem = 'm' | 'ft';

export type BuildingType = 'bungalow' | 'multi_story' | 'commercial';

export type StructuralSystem = 'load_bearing' | 'rc_frame';

export type StandardPhaseId =
  | 'setup'
  | 'plan_reader'
  | 'takeoff_review'
  | 'foundation'
  | 'frame'
  | 'walls'
  | 'roof'
  | 'finishes'
  | 'price_book'
  | 'boq';

export type PhaseId = StandardPhaseId | `custom-${string}`;

export type EstimablePhaseId = Exclude<
  PhaseId,
  'setup' | 'plan_reader' | 'takeoff_review' | 'price_book' | 'boq'
>;

export type BlockSize = '9inch' | '6inch' | '5inch';

export type WallBlockType = '9inch_hollow' | '9inch_solid' | '6inch_hollow' | '5inch' | 'brick';

export type WallMortarMix = '1:6' | '1:4';

export type BlockKind = 'solid' | 'hollow';

export type LintelType = 'openings_only' | 'continuous_chain' | 'none';

export type RoofShape = 'gable' | 'hip' | 'dutch_gable' | 'mono' | 'flat_parapet';

export type RoofPitchMode = 'degrees' | 'rise_run';

export type RoofMemberSize = '2x6' | '2x4' | '2x3' | '2x2' | 'steel_truss' | 'steel_purlin';

export type TrussMaterial = 'timber' | 'steel';

export type RoofSheetType = 'longspan_alu' | 'stone_coated' | 'corrugated';

export type CeilingType = 'pop' | 'pvc_strips' | 'gypsum_acoustic' | 'pvc_acoustic';

export type VolumePricingMode = 'm3' | 'trip';

export type RoofPricingMode = 'm2' | 'sheet';

export type RebarDiameter = 'Y8' | 'Y10' | 'Y12' | 'Y16' | 'Y20';

export interface ConcreteMixRatio {
  id: string;
  label: string;
  cementPart: number;
  sandPart: number;
  granitePart: number;
  description?: string;
}

export interface EngineeringStandards {
  concreteDryBulkingFactor: number;
  mortarDryBulkingFactor: number;
  cementDensityKgPerM3: number;
  cementBagWeightKg: number;
  mixRatios: ConcreteMixRatio[];

  blockLengthMm: number;
  blockHeightMm: number;
  mortarJointMm: number;
  autoCalcBlocksPerM2: boolean;
  customBlocksPerM2: number;
  blocksPerBag9Inch: number;
  blocksPerBag6Inch: number;
  blocksPerBag5Inch: number;

  rebarStandardLengthM: number;
  rebarLapHookPercent: number;
  bindingWireKgPerBar: number;

  wastageConcretePct: number;
  wastageBlocksPct: number;
  wastageRebarPct: number;
  wastageTimberFormworkPct: number;
  wastageRoofingPct: number;
  wastageTilingPct: number;
  wastagePaintCeilingPct: number;
}

export interface CustomMiscItem {
  id: string;
  label: string;
  category:
    | 'Binders & Aggregates'
    | 'Earthworks & DPM'
    | 'Masonry'
    | 'Reinforcement'
    | 'Timber & Formwork'
    | 'Roofing'
    | 'Finishes & MEP'
    | 'Site & External Works';
  quantity: number;
  unit: string;
  unitRate: number;
  note?: string;
}

export interface CustomPhase {
  id: `custom-${string}`;
  title: string;
  description: string;
  laborPercent: number;
  items: CustomMiscItem[];
}

export interface LineItemOverride {
  quantity?: number;
  unitRate?: number;
}

export interface ProjectSetup {
  projectName: string;
  clientName: string;
  projectLocation: string;
  companyName: string;
  companyTagline: string;
  buildingType: BuildingType;
  floors: number;
  structuralSystem: StructuralSystem;
  currencySymbol: string;
  wastagePercent: number;
  preliminariesPercent: number;
  contingencyPercent: number;
  profitPercent: number;
}

// --- Tab 2: Substructure (Multi-Section Foundation Builder) ---
export interface SiteClearanceRow {
  id: string;
  label: string;
  areaM2: number;
  stripDepthM: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationStripRow {
  id: string;
  label: string;
  count: number;
  lengthM: number;
  widthM: number;
  depthM: number;
  blindingThicknessM: number;
  blindingMixId: string;
  concreteThicknessM: number;
  concreteMixId: string;
  hasFootingRebar: boolean;
  barSize: 'Y12' | 'Y16';
  mainBarsCount: number;
  distSpacingMm: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationPadRow {
  id: string;
  label: string;
  count: number;
  lengthM: number;
  widthM: number;
  depthM: number;
  blindingThicknessM: number;
  blindingMixId: string;
  concreteThicknessM: number;
  concreteMixId: string;
  bottomBarSize: 'Y12' | 'Y16';
  bottomSpacingMm: number;
  topMesh: boolean;
  topBarSize: 'Y12' | 'Y16';
  topSpacingMm: number;
  starterBarsPerPad: number;
  starterBarSize: 'Y12' | 'Y16' | 'Y20';
  starterBarLengthM: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationRaftRow {
  id: string;
  label: string;
  areaM2: number;
  excavationDepthM: number;
  blindingThicknessM: number;
  blindingMixId: string;
  slabThicknessM: number;
  concreteMixId: string;
  beamGridLengthM: number;
  beamWidthM: number;
  beamDepthM: number;
  bottomBarSize: 'Y12' | 'Y16';
  bottomSpacingMm: number;
  topBarSize: 'Y12' | 'Y16';
  topSpacingMm: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationPileCapRow {
  id: string;
  label: string;
  count: number;
  lengthM: number;
  widthM: number;
  capThicknessM: number;
  excavationDepthM: number;
  blindingThicknessM: number;
  blindingMixId: string;
  concreteMixId: string;
  bottomBarSize: 'Y12' | 'Y16' | 'Y20';
  bottomSpacingMm: number;
  topMat: boolean;
  topBarSize: 'Y12' | 'Y16';
  topSpacingMm: number;
  starterBarsPerCap: number;
  starterBarSize: 'Y12' | 'Y16' | 'Y20';
  starterBarLengthM: number;
}

export interface FoundationWallRow {
  id: string;
  label: string;
  lengthM: number;
  courses: number; // e.g. 4 courses = 0.9m
  blockSize: BlockSize;
  blockKind: BlockKind;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationSlabRow {
  id: string;
  label: string;
  areaM2: number;
  hardcoreThicknessM: number;
  includeAntiTermite: boolean;
  antiTermiteLitersPerM2: number;
  includeDPM: boolean;
  includeBRCMesh: boolean;
  oversiteThicknessM: number;
  concreteMixId: string;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FoundationInputs {
  siteClearances: SiteClearanceRow[];
  stripTrenches: FoundationStripRow[];
  padFootings: FoundationPadRow[];
  raftSlabs: FoundationRaftRow[];
  pileCaps: FoundationPileCapRow[];
  foundationWalls: FoundationWallRow[];
  floorSlabs: FoundationSlabRow[];
  miscItems: CustomMiscItem[];
}

export interface SubstructureStepBreakdown {
  clearedAreaM2: number;
  topsoilVolM3: number;
  trenchPitExcVolM3: number;
  backfillVolM3: number;
  cartAwayVolM3: number;
  blindingVolM3: number;
  footingConcreteVolM3: number;
  oversiteConcreteVolM3: number;
  subWallAreaM2: number;
  subBlocksTotal: number;
  hardcoreVolM3: number;
  antiTermiteLiters: number;
  dpmAreaM2: number;
  brcMeshAreaM2: number;
  rebarTotalMeters: number;
}

// --- Tab 3: Structural Frame & Multi-Story (Detailed RC / Steel Builder) ---
export interface FrameColumnRow {
  id: string;
  typeTag: string; // e.g. "C1"
  label: string;
  materialType: 'rc' | 'steel';
  count: number;
  widthM: number;
  depthM: number;
  heightM: number;
  concreteMixId: string;
  barsPerMember: number;
  mainBarSize: 'Y12' | 'Y16' | 'Y20';
  stirrupBarSize: 'Y8' | 'Y10';
  stirrupSpacingMm: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FrameBeamRow {
  id: string;
  typeTag: string; // e.g. "GB1", "B1", "RB1"
  beamLevel: 'ground' | 'floor' | 'roof';
  label: string;
  count: number;
  lengthM: number;
  widthM: number;
  depthM: number;
  concreteMixId: string;
  topBarsCount: number;
  topBarSize: 'Y12' | 'Y16' | 'Y20';
  bottomBarsCount: number;
  bottomBarSize: 'Y12' | 'Y16' | 'Y20';
  stirrupBarSize: 'Y8' | 'Y10';
  stirrupSpacingMm: number;
  includeSoffitFormwork: boolean;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FrameSlabRow {
  id: string;
  label: string;
  areaM2: number;
  thicknessM: number;
  concreteMixId: string;
  bottomBarSize: 'Y10' | 'Y12' | 'Y16';
  bottomMainSpacingMm: number;
  bottomDistSpacingMm: number;
  topCrankedBars: boolean;
  topBarSize: 'Y10' | 'Y12';
  topSpacingMm: number;
  autoFormwork: boolean;
  customFormworkAreaM2: number;
  propSpacingM2PerProp: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface FrameStaircaseRow {
  id: string;
  label: string;
  flightCount: number;
  widthM: number;
  waistThicknessM: number;
  riserHeightM: number;
  treadDepthM: number;
  stepsPerFlight: number;
  landingAreaM2: number;
  concreteMixId: string;
  mainBarSize: 'Y12' | 'Y16';
  mainSpacingMm: number;
  distBarSize: 'Y10' | 'Y12';
  distSpacingMm: number;
}

export interface FrameInputs {
  columnGroups: FrameColumnRow[];
  beamGroups: FrameBeamRow[];
  slabGroups: FrameSlabRow[];
  staircases: FrameStaircaseRow[];
  miscItems: CustomMiscItem[];
}

export interface BBSRow {
  diameter: RebarDiameter;
  rawMeters: number;
  withLapMeters: number;
  lengthsCount: number;
  unitWeightKgPerM: number;
  totalWeightKg: number;
  totalWeightTons: number;
}

export interface FrameScheduleSummary {
  bbsRows: BBSRow[];
  totalRebarLengths: number;
  totalSteelKg: number;
  totalSteelTons: number;
  bindingWireKg: number;
  bindingWireRolls25Kg: number;
  columnFormworkM2: number;
  beamFormworkM2: number;
  slabFormworkM2: number;
  stairFormworkM2: number;
  totalFormworkM2: number;
  marineBoardSheets: number;
  propsCount: number;
  timber2x4Lengths: number;
  timber2x3Lengths: number;
}

// --- Tab 4: Walls & Lintels (Multi-Floor & Multi-Zone) ---
export type WallOpeningKind = 'door' | 'window' | 'arch' | 'curtain_wall';

export interface WallOpening {
  id: string;
  tag: string; // e.g. D1, W1, A1, CW1
  kind: WallOpeningKind;
  label: string;
  widthM: number;
  heightM: number;
  count: number;
  fromPlanReader?: boolean;
}

export interface WallSegmentRow {
  id: string;
  label: string;
  lengthM: number;
  heightM: number;
  blockType: WallBlockType;
  mortarMix: WallMortarMix;
  lintelType: LintelType;
  /** @deprecated legacy compatibility fallback */
  blockSize?: BlockSize;
  fromPlanReader?: boolean;
}

export interface WallFloorConfig {
  id: string;
  label: string;
  segments: WallSegmentRow[];
  openings: WallOpening[];
  sourcePlanLevelId?: string;
  appliedFromPlanAt?: string;
}

export interface WallsInputs {
  floors: WallFloorConfig[];
  miscItems: CustomMiscItem[];
}

// --- Tab 5: Roofing Multi-Wing Geometry & Truss Engine ---
export interface RoofWing {
  id: string;
  label: string;
  roofShape: RoofShape;
  spanM: number;
  lengthM: number;
  overhangM: number;
  pitchMode: RoofPitchMode;
  pitchDegrees: number;
  riseOver12: number;
  trussSpacingM: number;
  purlinSpacingM: number;
  trussMaterial: TrussMaterial;
  marketLengthM: number;
  tieBeamSize: RoofMemberSize;
  rafterSize: RoofMemberSize;
  kingPostSize: RoofMemberSize;
  strutSize: RoofMemberSize;
  wallPlateSize: RoofMemberSize;
  purlinSize: RoofMemberSize;
  sheetType: RoofSheetType;
  sheetEffectiveWidthM: number;
  sheetStandardLengthM: number;
  sheetEndOverlapM: number;
  valleyLengthM: number;
  flashingLengthM: number;
  fromPlanReader?: boolean;
  sourcePlanLevelId?: string;
}

export interface RoofInputs {
  wings: RoofWing[];
  miscItems: CustomMiscItem[];
}

// --- Tab 6: Detailed Finishes, Joinery & MEP ---
export type PlasterSurfaceKind = 'internal_wall' | 'external_wall' | 'soffit' | 'custom';

export interface PlasterZoneRow {
  id: string;
  label: string;
  surfaceKind: PlasterSurfaceKind;
  autoPullFromWalls: boolean;
  includeSoffits: boolean;
  customAreaM2: number;
  thicknessMm: number;
  cementRatio: number;
  sandRatio: number;
}

export type TilingZoneKind = 'floor' | 'wall' | 'skirting' | 'granite_step';

export interface TilingZoneRow {
  id: string;
  label: string;
  kind: TilingZoneKind;
  areaM2: number;
  tileWidthMm: number;
  tileLengthMm: number;
  piecesPerCarton: number;
  cartonCoverageM2: number;
  screedThicknessMm: number;
  includeGrout: boolean;
  fromPlanReader?: boolean;
}

export type CeilingFrameType = 'timber_2x2' | 'steel_channel';

export interface CeilingZoneRow {
  id: string;
  label: string;
  areaM2: number;
  ceilingType: CeilingType;
  frameType: CeilingFrameType;
  fromPlanReader?: boolean;
}

export type FinishOpeningPresetKey =
  | 'security_door'
  | 'flush_door'
  | 'frame_shutter'
  | 'window'
  | 'lock_ironmongery'
  | 'burglary_proof'
  | 'stair_handrail'
  | 'balcony_balustrade'
  | 'custom';

export interface FinishOpeningRow {
  id: string;
  label: string;
  presetKey: FinishOpeningPresetKey;
  count: number;
  unit: string;
  customUnitRate: number;
  fromPlanReader?: boolean;
}

export type PaintCategoryType =
  | 'interior_emulsion'
  | 'exterior_weathershield'
  | 'ceiling_paint'
  | 'gloss_oil';

export type PaintAutoPullSource =
  | 'none'
  | 'internal_walls'
  | 'external_walls'
  | 'all_walls_ceiling'
  | 'ceiling_only';

export interface PaintingZoneRow {
  id: string;
  label: string;
  paintType: PaintCategoryType;
  autoPullSource: PaintAutoPullSource;
  /** @deprecated kept for state migration */
  autoPullWallsCeiling?: boolean;
  customAreaM2: number;
  primerCoats: number;
  finishCoats: number;
  coverageM2PerLiter: number;
  /** @deprecated kept for state migration */
  primerCoverageM2?: number;
  /** @deprecated kept for state migration */
  finishCoverageM2?: number;
}

export type MEPCategory =
  | 'conduit'
  | 'cables'
  | 'db_power'
  | 'fittings'
  | 'water_supply'
  | 'drainage'
  | 'sanitary'
  | 'septic'
  | 'allowance';

export type MEPPresetKey =
  | 'conduit_pack'
  | 'cable_1_5mm'
  | 'cable_2_5mm'
  | 'cable_4mm'
  | 'cable_16mm'
  | 'db_board'
  | 'light_point'
  | 'socket_point'
  | 'pipe_run'
  | 'drainage_pipe'
  | 'wc'
  | 'washbasin'
  | 'shower_mixer'
  | 'water_heater'
  | 'septic_soakaway'
  | 'custom';

export interface MEPSystemRow {
  id: string;
  label: string;
  mode: 'percentage' | 'itemized';
  mepCategory: MEPCategory;
  percentOfStructural: number;
  presetKey: MEPPresetKey;
  quantity: number;
  unit: string;
  customUnitRate: number;
}

export interface FinishesMEPInputs {
  plasterZones: PlasterZoneRow[];
  tilingZones: TilingZoneRow[];
  ceilingZones: CeilingZoneRow[];
  openingItems: FinishOpeningRow[];
  paintingZones: PaintingZoneRow[];
  mepItems: MEPSystemRow[];
  miscItems: CustomMiscItem[];
}

export interface PriceBook {
  cementBag50kg: number;

  sharpSandMode: VolumePricingMode;
  sharpSandPerM3: number;
  sharpSandPerTrip: number;
  sharpSandTripM3: number;

  plasterSandMode: VolumePricingMode;
  plasterSandPerM3: number;
  plasterSandPerTrip: number;
  plasterSandTripM3: number;

  graniteMode: VolumePricingMode;
  granitePerM3: number;
  granitePerTrip: number;
  graniteTripM3: number;

  siteClearancePerM2: number;
  excavationPerM3: number;
  hardcorePerM3: number;
  antiTermitePerLiter: number;
  dpmRoll100m2: number;
  brcMeshPerM2: number;

  block9Inch: number;
  block9InchSolid: number;
  block6Inch: number;
  block5Inch: number;
  brickUnit: number;

  ironY20: number;
  ironY16: number;
  ironY12: number;
  ironY10: number;
  ironY8: number;
  bindingWirePerKg: number;
  galvBindingWireKg: number;

  timber2x6: number;
  timber2x4: number;
  timber2x3: number;
  timber2x2: number;
  marineBoardSheet: number;
  propUnitRate: number;

  steelTruss6m: number;
  steelPurlin6m: number;
  steelCeilingChannel3m: number;

  roofSheetMode: RoofPricingMode;
  roofSheetPerM2: number;
  roofSheetPerSheet: number;
  roofSheetCoverageM2: number;
  ridgeCapUnit: number;
  valleyGutter3m: number;
  flashing3m: number;
  fasciaBoard36m: number;
  roofingNailsKg: number;

  floorTileCarton: number;
  wallTileCarton: number;
  skirtingTileM2: number;
  graniteStepM2: number;
  tileAdhesiveBag: number;
  whiteCementGroutKg: number;

  popPlasterBag: number;
  popFibreRoll: number;
  pvcAcousticPanel: number;
  pvcCornice3m: number;
  wallAngle3m: number;
  gypsumBoardSheet: number;

  paintPrimerDrum20L: number;
  paintDrum20L: number;
  interiorPaintDrum20L: number;
  exteriorPaintDrum20L: number;
  ceilingPaintDrum20L: number;
  glossOilPaint4L: number;
  paintGallon4L: number;

  securityDoorUnit: number;
  flushDoorUnit: number;
  windowUnit: number;
  lockIronmongerySet: number;
  burglaryProofUnit: number;
  handrailBalustradePerM: number;

  conduitPackRate: number;
  cable1_5mmCoil: number;
  cable2_5mmCoil: number;
  cable4mmCoil: number;
  cable16mmPerM: number;
  lightPointRate: number;
  socketPointRate: number;
  dbBoardRate: number;
  wcUnitRate: number;
  washbasinRate: number;
  showerSetRate: number;
  waterHeaterRate: number;
  pipeRunPerM: number;
  drainagePipe3mRate: number;
  septicSoakawayRate: number;

  laborPctFoundation: number;
  laborPctFrame: number;
  laborPctWalls: number;
  laborPctRoof: number;
  laborPctFinishes: number;
}

export type MaterialKey =
  | 'cement'
  | 'sharp_sand'
  | 'plaster_sand'
  | 'granite'
  | 'site_clearance'
  | 'excavation'
  | 'hardcore'
  | 'anti_termite'
  | 'dpm_roll'
  | 'brc_mesh'
  | 'block_9'
  | 'block_6'
  | 'block_5'
  | 'brick'
  | 'iron_y20'
  | 'iron_y16'
  | 'iron_y12'
  | 'iron_y10'
  | 'iron_y8'
  | 'binding_wire'
  | 'timber_2x6'
  | 'timber_2x4'
  | 'timber_2x3'
  | 'timber_2x2'
  | 'formwork_board'
  | 'prop_unit'
  | 'steel_truss'
  | 'steel_purlin'
  | 'steel_channel'
  | 'roof_sheets'
  | 'ridge_cap'
  | 'valley_gutter'
  | 'roof_flashing'
  | 'fascia_board'
  | 'roofing_nails'
  | 'floor_tiles'
  | 'wall_tiles'
  | 'tile_adhesive'
  | 'white_grout'
  | 'ceiling_unit'
  | 'pop_fibre'
  | 'paint_primer'
  | 'paint_drum'
  | 'paint_gallon'
  | 'doors_windows'
  | 'mep_systems'
  | 'custom_misc'
  | 'sundries'
  | 'labor';

export interface MaterialLineItem {
  id: string;
  key: MaterialKey;
  phaseId: EstimablePhaseId;
  name: string;
  category:
    | 'Binders & Aggregates'
    | 'Earthworks & DPM'
    | 'Masonry'
    | 'Reinforcement'
    | 'Timber & Formwork'
    | 'Roofing'
    | 'Finishes & MEP'
    | 'Site & External Works'
    | 'Artisan Labor';
  baseQuantity: number;
  wastageQuantity: number;
  formulaQuantity: number;
  formulaUnitRate: number;
  totalQuantity: number;
  unit: string;
  unitRate: number;
  totalCost: number;
  isQuantityOverridden?: boolean;
  isRateOverridden?: boolean;
  note?: string;
}

export interface EngineeringMetric {
  label: string;
  value: string;
}

export interface PhaseEstimate {
  phaseId: EstimablePhaseId;
  title: string;
  isCustom?: boolean;
  engineeringMetrics?: EngineeringMetric[];
  items: MaterialLineItem[];
  materialSubtotal: number;
  laborPercent: number;
  laborCost: number;
  phaseTotal: number;
}

export type LaborTradeKey =
  | 'masonry'
  | 'carpentry_formwork'
  | 'iron_bending'
  | 'roofing'
  | 'plastering'
  | 'tiling'
  | 'painting'
  | 'electrical'
  | 'plumbing'
  | 'ceilings_joinery_other';

export interface TradeLaborRow {
  trade: LaborTradeKey;
  label: string;
  materialBaseCost: number;
  laborCost: number;
  sharePercent: number;
}

export interface ConsolidatedMaterialRow {
  mapKey: string;
  key: MaterialKey;
  name: string;
  category: MaterialLineItem['category'];
  totalQuantity: number;
  unit: string;
  avgUnitRate: number;
  totalCost: number;
  breakdownNote?: string;
  priceBookField?: keyof PriceBook;
  itemIds: string[];
}

export interface MasterBOQ {
  allPhases: PhaseEstimate[];
  phases: PhaseEstimate[];
  consolidated: ConsolidatedMaterialRow[];
  tradeLaborBreakdown: TradeLaborRow[];
  baseMaterialCost: number;
  wastageCost: number;
  totalMaterialCost: number;
  totalLaborCost: number;
  preliminariesCost: number;
  contingencyCost: number;
  profitCost: number;
  grandTotal: number;
  costPerSqm: number;
}

// --- Plan Reader & Multi-Sheet Design Set Takeoff ---
export type PlanWallRole = 'external' | 'internal' | 'partition';

export type PlanBlockGuess =
  | '9inch_hollow'
  | '9inch_solid'
  | '6inch_hollow'
  | '5inch'
  | 'unknown';

export type DesignSheetCategory =
  | 'floor_plan'
  | 'section'
  | 'elevation'
  | 'roof_plan'
  | 'structural_detail'
  | 'schedule';

export type DrawingUnit = 'mm' | 'cm' | 'm' | 'ft_in' | 'unknown';
export type UnitConfidence = 'high' | 'medium' | 'low';

export interface PlanWallItem {
  id: string;
  label: string;
  rawReadText: string;
  lengthM: number;
  heightM: number;
  wallRole: PlanWallRole;
  blockGuess: PlanBlockGuess;
  isUnclearOrEstimated: boolean;
  note?: string;
}

export interface PlanOpeningItem {
  id: string;
  tag: string;
  kind: WallOpeningKind;
  label: string;
  rawReadText: string;
  widthM: number;
  heightM: number;
  sillHeightM?: number | null;
  frameMaterial?: string;
  count: number;
  isUnclearOrEstimated: boolean;
  note?: string;
}

export interface SheetHeightMetrics {
  floorToFloorHeightM: number | null;
  clearWallHeightM: number | null;
  slabThicknessM: number | null;
  foundationDepthM: number | null;
  substructureWallHeightM: number | null;
  roofPitchDeg: number | null;
  roofRiseM: number | null;
  parapetOrGableHeightM: number | null;
  notes?: string;
}

export interface SheetRoofWingItem {
  id: string;
  label: string;
  roofShape: RoofShape;
  spanM: number;
  lengthM: number;
  overhangM: number;
  pitchDegrees: number | null;
  sheetTypeGuess?: RoofSheetType;
  isUnclearOrEstimated: boolean;
  note?: string;
}

export type StructuralMemberKind =
  | 'strip_footing'
  | 'pad_footing'
  | 'raft'
  | 'column'
  | 'beam'
  | 'slab'
  | 'lintel';

export interface SheetStructuralMemberItem {
  id: string;
  memberType: StructuralMemberKind;
  tag: string;
  label: string;
  scopeTag: string;
  count: number;
  lengthM: number;
  widthM: number;
  depthOrThicknessM: number;
  rebarSummary: string;
  mainBarSize: 'Y12' | 'Y16' | 'Y20';
  barsCount: number;
  stirrupBarSize: 'Y8' | 'Y10';
  stirrupSpacingMm: number;
  concreteMixLabel?: string;
  isUnclearOrEstimated: boolean;
  note?: string;
}

export type FinishScheduleTarget =
  | 'floor_tile'
  | 'wall_tile'
  | 'ceiling'
  | 'plaster'
  | 'paint';

export interface SheetFinishSpecItem {
  id: string;
  finishTarget: FinishScheduleTarget;
  areaScopeTag: string;
  label: string;
  specSummary: string;
  areaM2: number | null;
  isUnclearOrEstimated: boolean;
  note?: string;
}

export interface DesignSheet {
  id: string;
  sheetCode: string; // e.g., A-101, S-01
  title: string; // e.g., "Ground Floor Plan", "Section A-A"
  category: DesignSheetCategory;
  scopeTag: string; // e.g., "Ground Floor", "1st Floor", "Roof", "Substructure", "Whole Building"
  wallHeightM: number;
  selectedForScan?: boolean;
  fileName?: string;
  imageDataUrl?: string;
  thumbnailDataUrl?: string;
  pageInfo?: string;
  sourcePdfPage?: number;
  sourcePdfTotalPages?: number;
  detectedUnit: DrawingUnit;
  unitConfidence: UnitConfidence;
  unitConfidenceReason?: string;
  unitOverride: DrawingUnit | 'auto';
  appliedScaleFactor?: number;
  overallLengthM?: number | null;
  overallWidthM?: number | null;
  footprintAreaM2?: number | null;
  footprintNote?: string;
  warnings: string[];
  extractionStatus: 'idle' | 'extracting' | 'extracted' | 'error';
  extractionError?: string;
  lastExtractedAt?: string;
  walls: PlanWallItem[];
  openings: PlanOpeningItem[];
  heights: SheetHeightMetrics;
  roofWings: SheetRoofWingItem[];
  structuralMembers: SheetStructuralMemberItem[];
  finishesSpecs: SheetFinishSpecItem[];
}

export type ReconciliationSeverity = 'conflict' | 'missing' | 'resolved';

export type ReconciliationPhase =
  | 'foundation'
  | 'frame'
  | 'walls'
  | 'openings'
  | 'roof'
  | 'finishes';

export interface ReconciliationIssue {
  id: string;
  severity: ReconciliationSeverity;
  phase: ReconciliationPhase;
  scopeTag: string;
  title: string;
  description: string;
  sourceSheets: string[];
  suggestedFix?: string;
}

export type UnifiedTakeoffPhase =
  | 'foundation'
  | 'frame'
  | 'walls'
  | 'openings'
  | 'roof'
  | 'finishes';

export interface UnifiedTakeoffRow {
  id: string;
  phase: UnifiedTakeoffPhase;
  subType:
    | 'strip_footing'
    | 'pad_footing'
    | 'raft_slab'
    | 'floor_footprint'
    | 'substructure_wall'
    | 'column'
    | 'beam'
    | 'suspended_slab'
    | 'wall_run'
    | 'opening'
    | 'roof_wing'
    | 'finish_zone';
  scopeTag: string; // Floor or phase scope e.g., "Ground Floor", "Roof", "Substructure"
  tag: string;
  label: string;
  roleOrKind: string; // e.g. 'external', 'door', 'pad_footing', 'gable', 'floor_tile'
  specLabel: string; // e.g. '9" Hollow', '4Y16 + Y8@200', 'Longspan Alu', '600x600 Porcelain'
  lengthM: number;
  widthM: number;
  heightOrDepthM: number;
  areaM2: number;
  count: number;
  sourceSheets: string[]; // e.g., ["A-101 Ground Floor Plan", "A-301 Section A-A"]
  provenanceNote: string; // e.g., "Length from Floor Plan; Height synced from Section A-A"
  status: 'verified' | 'reconciled' | 'needs_review' | 'conflict';
  included: boolean;
  isUserEdited?: boolean;
  // Extra engineering metadata carried cleanly to BOQ phases
  meta?: {
    blockType?: WallBlockType;
    openingKind?: WallOpeningKind;
    roofShape?: RoofShape;
    roofOverhangM?: number;
    roofPitchDeg?: number;
    roofSheetType?: RoofSheetType;
    mainBarSize?: 'Y12' | 'Y16' | 'Y20';
    barsCount?: number;
    stirrupBarSize?: 'Y8' | 'Y10';
    stirrupSpacingMm?: number;
    finishTarget?: FinishScheduleTarget;
    structuralMemberType?: StructuralMemberKind;
    rebarSummary?: string;
    concreteMixLabel?: string;
  };
}

/** @deprecated Kept for seamless state migration from single-plan v1 data */
export interface PlanFloorLevel {
  id: string;
  levelTag: string;
  levelKind: 'floor' | 'roof_layout';
  wallHeightM: number;
  fileName?: string;
  imageDataUrl?: string;
  pageInfo?: string;
  detectedUnit?: string;
  overallLengthM?: number | null;
  overallWidthM?: number | null;
  footprintAreaM2?: number | null;
  footprintNote?: string;
  warnings: string[];
  extractionStatus: 'idle' | 'extracting' | 'extracted' | 'error';
  extractionError?: string;
  lastExtractedAt?: string;
  lastAppliedAt?: string;
  walls: PlanWallItem[];
  openings: PlanOpeningItem[];
}

export interface PlanReaderState {
  sheets: DesignSheet[];
  unifiedTakeoff: UnifiedTakeoffRow[];
  reconciliationIssues: ReconciliationIssue[];
  lastReconciledAt?: string;
  lastAppliedAt?: string;
  /** @deprecated legacy compatibility array migrated into sheets */
  levels?: PlanFloorLevel[];
  applyTargetMode: 'replace_synced' | 'append';
  syncOptions: {
    updateWalls: boolean;
    updateFoundation: boolean;
    updateFrameSlabs: boolean;
    updateRoof: boolean;
    updateFinishes: boolean;
  };
}

export interface AppState {
  unitSystem: UnitSystem;
  activePhase: PhaseId;
  includedPhases: Record<string, boolean>;
  setup: ProjectSetup;
  standards: EngineeringStandards;
  planReader: PlanReaderState;
  foundation: FoundationInputs;
  frame: FrameInputs;
  walls: WallsInputs;
  roof: RoofInputs;
  finishes: FinishesMEPInputs;
  customPhases: CustomPhase[];
  overrides: Record<string, LineItemOverride>;
  supplierNotes: Record<string, string>;
  priceBook: PriceBook;
}

export interface SavedProjectEntry {
  id: string;
  name: string;
  location: string;
  clientName: string;
  updatedAt: string;
  grandTotalSnapshot: number;
  currencySymbol: string;
  state: AppState;
}
