import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileImage,
  FileUp,
  GitMerge,
  HardDrive,
  Loader2,
  Maximize2,
  Plus,
  RefreshCw,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  DesignSheet,
  DesignSheetCategory,
  DrawingUnit,
  FinishScheduleTarget,
  PhaseId,
  PlanBlockGuess,
  PlanOpeningItem,
  PlanReaderState,
  PlanWallItem,
  PlanWallRole,
  RoofShape,
  RoofSheetType,
  SheetFinishSpecItem,
  SheetHeightMetrics,
  SheetRoofWingItem,
  SheetStructuralMemberItem,
  StructuralMemberKind,
  UnitConfidence,
  UnitSystem,
  WallOpeningKind,
} from '../../types/estimation';
import {
  createDesignSheet,
  EMPTY_SHEET_HEIGHTS,
  uid,
} from '../../utils/defaults';
import {
  CATEGORY_LABELS,
  computeUnitRescaleFactor,
  inferSheetMetadataFromFilename,
  reconcileDesignSet,
  rescaleDesignSheet,
  SCOPE_PRESETS,
  UNIT_LABELS,
} from '../../utils/designSetReconciler';
import {
  DEFAULT_MAX_PDF_PAGES,
  processPlanUploadFile,
} from '../../utils/planFileProcessor';
import { deleteSheetImages } from '../../utils/sheetImageStore';
import { DimensionInput } from '../DimensionInput';
import { PageHeader } from '../PageHeader';
import { SheetDataEditor } from '../plan-reader/SheetDataEditor';

interface PlanReaderPhaseProps {
  stepNum?: string;
  planReader: PlanReaderState;
  unitSystem: UnitSystem;
  onChange: (updated: PlanReaderState) => void;
  onNavigatePhase: (phase: PhaseId) => void;
}

interface ApiWallResult {
  idLabel?: string;
  rawReadText?: string;
  lengthM?: number;
  wallRole?: string;
  blockThicknessGuess?: string;
  isUnclearOrEstimated?: boolean;
  note?: string;
}

interface ApiOpeningResult {
  tag?: string;
  kind?: string;
  label?: string;
  rawReadText?: string;
  widthM?: number;
  heightM?: number;
  sillHeightM?: number | null;
  frameMaterial?: string;
  count?: number;
  isUnclearOrEstimated?: boolean;
  note?: string;
}

interface ApiHeightsResult {
  floorToFloorHeightM?: number | null;
  clearWallHeightM?: number | null;
  slabThicknessM?: number | null;
  foundationDepthM?: number | null;
  substructureWallHeightM?: number | null;
  roofPitchDeg?: number | null;
  roofRiseM?: number | null;
  parapetOrGableHeightM?: number | null;
  notes?: string;
}

interface ApiRoofWingResult {
  label?: string;
  roofShape?: string;
  spanM?: number;
  lengthM?: number;
  overhangM?: number;
  pitchDegrees?: number | null;
  sheetTypeGuess?: string;
  isUnclearOrEstimated?: boolean;
  note?: string;
}

interface ApiStructuralMemberResult {
  memberType?: string;
  tag?: string;
  label?: string;
  scopeTag?: string;
  count?: number;
  lengthM?: number;
  widthM?: number;
  depthOrThicknessM?: number;
  rebarSummary?: string;
  mainBarSize?: string;
  barsCount?: number;
  stirrupBarSize?: string;
  stirrupSpacingMm?: number;
  concreteMixLabel?: string;
  isUnclearOrEstimated?: boolean;
  note?: string;
}

interface ApiFinishSpecResult {
  finishTarget?: string;
  areaScopeTag?: string;
  label?: string;
  specSummary?: string;
  areaM2?: number | null;
  isUnclearOrEstimated?: boolean;
  note?: string;
}

interface ApiExtractResponse {
  detectedUnit?: string;
  unitConfidence?: string;
  unitConfidenceReason?: string;
  overallLengthM?: number | null;
  overallWidthM?: number | null;
  footprintAreaM2?: number | null;
  footprintNote?: string;
  warnings?: string[];
  walls?: ApiWallResult[];
  openings?: ApiOpeningResult[];
  heights?: ApiHeightsResult;
  roofWings?: ApiRoofWingResult[];
  structuralMembers?: ApiStructuralMemberResult[];
  finishesSpecs?: ApiFinishSpecResult[];
  error?: string;
}

function normalizeDrawingUnit(raw?: string): DrawingUnit {
  if (raw === 'mm' || raw === 'cm' || raw === 'm' || raw === 'ft_in') return raw;
  if (raw === 'ft' || raw === 'in' || raw === 'feet') return 'ft_in';
  return 'unknown';
}

function normalizeUnitConfidence(raw?: string): UnitConfidence {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return 'medium';
}

function normalizeWallRole(raw?: string): PlanWallRole {
  if (raw === 'external' || raw === 'internal' || raw === 'partition') return raw;
  return 'internal';
}

function normalizeBlockGuess(raw?: string): PlanBlockGuess {
  if (
    raw === '9inch_hollow' ||
    raw === '9inch_solid' ||
    raw === '6inch_hollow' ||
    raw === '5inch' ||
    raw === 'unknown'
  ) {
    return raw;
  }
  if (raw === '9inch') return '9inch_hollow';
  if (raw === '6inch') return '6inch_hollow';
  return 'unknown';
}

function normalizeOpeningKind(raw?: string): WallOpeningKind {
  if (raw === 'door' || raw === 'window' || raw === 'arch' || raw === 'curtain_wall') return raw;
  return 'door';
}

function normalizeRoofShape(raw?: string): RoofShape {
  if (
    raw === 'gable' ||
    raw === 'hip' ||
    raw === 'dutch_gable' ||
    raw === 'mono' ||
    raw === 'flat_parapet'
  ) {
    return raw;
  }
  return 'hip';
}

function normalizeSheetType(raw?: string): RoofSheetType {
  if (raw === 'longspan_alu' || raw === 'stone_coated' || raw === 'corrugated') return raw;
  return 'longspan_alu';
}

function normalizeStructMemberType(raw?: string): StructuralMemberKind {
  if (
    raw === 'strip_footing' ||
    raw === 'pad_footing' ||
    raw === 'raft' ||
    raw === 'column' ||
    raw === 'beam' ||
    raw === 'slab' ||
    raw === 'lintel'
  ) {
    return raw;
  }
  return 'column';
}

function normalizeMainBarSize(raw?: string): 'Y12' | 'Y16' | 'Y20' {
  if (raw === 'Y12' || raw === 'Y16' || raw === 'Y20') return raw;
  return 'Y16';
}

function normalizeStirrupSize(raw?: string): 'Y8' | 'Y10' {
  if (raw === 'Y8' || raw === 'Y10') return raw;
  return 'Y8';
}

function normalizeFinishTarget(raw?: string): FinishScheduleTarget {
  if (
    raw === 'floor_tile' ||
    raw === 'wall_tile' ||
    raw === 'ceiling' ||
    raw === 'plaster' ||
    raw === 'paint'
  ) {
    return raw;
  }
  return 'floor_tile';
}

function roundDim(val: unknown, fallback: number, min = 0.05): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.round(num * 100) / 100);
}

function nullablePositive(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) && val > 0
    ? Math.round(val * 1000) / 1000
    : null;
}

export const PlanReaderPhase: React.FC<PlanReaderPhaseProps> = ({
  stepNum = '02',
  planReader,
  unitSystem,
  onChange,
  onNavigatePhase,
}) => {
  const sheets =
    planReader.sheets.length > 0
      ? planReader.sheets
      : [createDesignSheet('Ground Floor Plan', 'floor_plan', 'Ground Floor', 'A-101', 3.0)];

  const [activeSheetId, setActiveSheetId] = useState<string>(sheets[0]?.id ?? '');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{
    fileName: string;
    pageNumber: number;
    totalPages: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [customScopeMode, setCustomScopeMode] = useState(false);

  const batchFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);

  const planReaderRef = useRef(planReader);
  planReaderRef.current = planReader;

  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0];

  useEffect(() => {
    if (activeSheet && !SCOPE_PRESETS.includes(activeSheet.scopeTag)) {
      setCustomScopeMode(true);
    } else {
      setCustomScopeMode(false);
    }
  }, [activeSheet?.id]);

  const commitPlanReader = (updater: (curr: PlanReaderState) => PlanReaderState) => {
    const next = updater(planReaderRef.current);
    planReaderRef.current = next;
    onChange(next);
  };

  const updateSheetById = (sheetId: string, patch: Partial<DesignSheet>) => {
    commitPlanReader((curr) => ({
      ...curr,
      sheets: curr.sheets.map((s) => (s.id === sheetId ? { ...s, ...patch } : s)),
    }));
  };

  const runReconciliation = (preserveUserEdits: boolean, customSheets?: DesignSheet[]) => {
    commitPlanReader((curr) => {
      const targetSheets = customSheets ?? curr.sheets;
      const result = reconcileDesignSet(targetSheets, curr.unifiedTakeoff, preserveUserEdits);
      return {
        ...curr,
        sheets: targetSheets,
        unifiedTakeoff: result.unifiedTakeoff,
        reconciliationIssues: result.issues,
        lastReconciledAt: result.lastReconciledAt,
      };
    });
  };

  const handleBatchFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadBusy(true);
    setUploadError(null);
    setUploadNotice(null);
    setPdfProgress(null);

    try {
      const files = Array.from(fileList);
      const createdSheets: DesignSheet[] = [];
      let baseCount = planReaderRef.current.sheets.filter(
        (s) => Boolean(s.imageDataUrl || s.thumbnailDataUrl) || s.extractionStatus === 'extracted'
      ).length;

      let truncatedMessage: string | null = null;

      for (const file of files) {
        const pages = await processPlanUploadFile(file, {
          maxPdfPages: DEFAULT_MAX_PDF_PAGES,
          onProgress: (info) => setPdfProgress(info),
        });

        for (const page of pages) {
          if (page.wasTruncated) {
            truncatedMessage = `"${file.name}" has ${page.totalPages} pages; rendered the first ${page.renderedPages} pages cleanly for focused batch review.`;
          }
          const inferred = inferSheetMetadataFromFilename(
            file.name,
            baseCount,
            page.textHint,
            pages.length > 1 ? page.pageNumber : undefined
          );
          const newSheet: DesignSheet = {
            ...createDesignSheet(
              inferred.title,
              inferred.category,
              inferred.scopeTag,
              inferred.sheetCode,
              3.0
            ),
            selectedForScan: true,
            fileName: file.name,
            imageDataUrl: page.dataUrl,
            thumbnailDataUrl: page.thumbnailDataUrl,
            sourcePdfPage: page.totalPages > 1 ? page.pageNumber : undefined,
            sourcePdfTotalPages: page.totalPages > 1 ? page.totalPages : undefined,
            pageInfo:
              page.totalPages > 1
                ? `PDF Page ${page.pageNumber} of ${page.totalPages}`
                : `${page.width}×${page.height}px`,
            extractionStatus: 'idle',
            extractionError: undefined,
          };
          createdSheets.push(newSheet);
          baseCount += 1;
        }
      }

      if (createdSheets.length > 0) {
        let firstNewId = createdSheets[0].id;
        commitPlanReader((curr) => {
          const existingSheets = curr.sheets;
          const onlyEmptyDefault =
            existingSheets.length === 1 &&
            !existingSheets[0].imageDataUrl &&
            existingSheets[0].extractionStatus === 'idle' &&
            existingSheets[0].walls.length === 0 &&
            existingSheets[0].openings.length === 0 &&
            existingSheets[0].structuralMembers.length === 0 &&
            existingSheets[0].roofWings.length === 0;

          const nextSheets = onlyEmptyDefault
            ? createdSheets
            : [...existingSheets, ...createdSheets];
          firstNewId =
            nextSheets[onlyEmptyDefault ? 0 : existingSheets.length]?.id ?? firstNewId;
          return {
            ...curr,
            sheets: nextSheets,
          };
        });
        setActiveSheetId(firstNewId);
        if (truncatedMessage) {
          setUploadNotice(truncatedMessage);
        } else if (createdSheets.length > 1) {
          setUploadNotice(
            `Split and added ${createdSheets.length} pages to your Design Set. Tag any sheet categories/levels below and uncheck pages you want to skip before scanning.`
          );
        }
      }
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to process selected design sheet files.'
      );
    } finally {
      setUploadBusy(false);
      setPdfProgress(null);
    }
  };

  const handleReplaceActiveSheetFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activeSheet) return;
    setUploadBusy(true);
    setUploadError(null);
    try {
      const file = fileList[0];
      const pages = await processPlanUploadFile(file, {
        maxPdfPages: 1,
        onProgress: (info) => setPdfProgress(info),
      });
      const firstPage = pages[0];
      if (firstPage) {
        updateSheetById(activeSheet.id, {
          fileName: file.name,
          imageDataUrl: firstPage.dataUrl,
          thumbnailDataUrl: firstPage.thumbnailDataUrl,
          sourcePdfPage: firstPage.totalPages > 1 ? firstPage.pageNumber : undefined,
          sourcePdfTotalPages: firstPage.totalPages > 1 ? firstPage.totalPages : undefined,
          pageInfo:
            firstPage.totalPages > 1
              ? `PDF Page ${firstPage.pageNumber} of ${firstPage.totalPages}`
              : `${firstPage.width}×${firstPage.height}px`,
          extractionStatus: 'idle',
          extractionError: undefined,
        });
      }
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to load replacement sheet image.'
      );
    } finally {
      setUploadBusy(false);
      setPdfProgress(null);
    }
  };

  const extractSingleSheet = async (sheetToRead: DesignSheet): Promise<boolean> => {
    if (!sheetToRead.imageDataUrl) {
      updateSheetById(sheetToRead.id, {
        extractionStatus: 'error',
        extractionError: 'Page image is still loading or missing. Re-upload this sheet.',
      });
      return false;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      updateSheetById(sheetToRead.id, {
        extractionStatus: 'error',
        extractionError:
          'You appear offline. Vision reading requires an internet connection; saved sheets and manual edits remain available offline.',
      });
      return false;
    }

    updateSheetById(sheetToRead.id, {
      extractionStatus: 'extracting',
      extractionError: undefined,
    });

    try {
      const res = await fetch('/api/plan-reader/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: sheetToRead.imageDataUrl,
          sheetCategory: sheetToRead.category,
          scopeTag: sheetToRead.scopeTag,
          defaultWallHeightM: sheetToRead.wallHeightM,
          unitPreference: unitSystem,
          unitOverride: sheetToRead.unitOverride,
        }),
      });

      const data = (await res.json()) as ApiExtractResponse;
      if (!res.ok) {
        throw new Error(data.error || `Sheet extraction failed (${res.status}).`);
      }

      const mappedWalls: PlanWallItem[] = Array.isArray(data.walls)
        ? data.walls
            .filter((w) => Number(w.lengthM) > 0)
            .map((w, idx) => ({
              id: uid('pwall'),
              label: (w.idLabel || `Wall ${idx + 1}`).trim(),
              rawReadText: (w.rawReadText || '—').trim(),
              lengthM: roundDim(w.lengthM, 1, 0.1),
              heightM:
                nullablePositive(data.heights?.clearWallHeightM) ??
                roundDim(sheetToRead.wallHeightM, 3.0, 0.5),
              wallRole: normalizeWallRole(w.wallRole),
              blockGuess: normalizeBlockGuess(w.blockThicknessGuess),
              isUnclearOrEstimated: Boolean(w.isUnclearOrEstimated),
              note: w.note || '',
            }))
        : [];

      const mappedOpenings: PlanOpeningItem[] = Array.isArray(data.openings)
        ? data.openings.map((op, idx) => {
            const kind = normalizeOpeningKind(op.kind);
            const fallbackW = kind === 'door' ? 0.9 : kind === 'window' ? 1.2 : 1.8;
            const fallbackH = kind === 'door' ? 2.1 : kind === 'window' ? 1.2 : 2.1;
            return {
              id: uid('pop'),
              tag: (op.tag || `${kind === 'door' ? 'D' : 'W'}${idx + 1}`).trim(),
              kind,
              label: (op.label || `${kind} ${idx + 1}`).trim(),
              rawReadText: (op.rawReadText || '—').trim(),
              widthM: roundDim(op.widthM, fallbackW, 0.2),
              heightM: roundDim(op.heightM, fallbackH, 0.2),
              sillHeightM: nullablePositive(op.sillHeightM),
              frameMaterial: (op.frameMaterial || '').trim(),
              count: Math.max(1, Math.round(Number(op.count) || 1)),
              isUnclearOrEstimated: Boolean(op.isUnclearOrEstimated),
              note: op.note || '',
            };
          })
        : [];

      const rawH = data.heights || {};
      const mappedHeights: SheetHeightMetrics = {
        ...EMPTY_SHEET_HEIGHTS,
        floorToFloorHeightM: nullablePositive(rawH.floorToFloorHeightM),
        clearWallHeightM: nullablePositive(rawH.clearWallHeightM),
        slabThicknessM: nullablePositive(rawH.slabThicknessM),
        foundationDepthM: nullablePositive(rawH.foundationDepthM),
        substructureWallHeightM: nullablePositive(rawH.substructureWallHeightM),
        roofPitchDeg:
          typeof rawH.roofPitchDeg === 'number' && rawH.roofPitchDeg > 0
            ? Math.round(rawH.roofPitchDeg * 10) / 10
            : null,
        roofRiseM: nullablePositive(rawH.roofRiseM),
        parapetOrGableHeightM: nullablePositive(rawH.parapetOrGableHeightM),
        notes: typeof rawH.notes === 'string' ? rawH.notes : '',
      };

      const mappedWings: SheetRoofWingItem[] = Array.isArray(data.roofWings)
        ? data.roofWings
            .filter((rw) => Number(rw.spanM) > 0 || Number(rw.lengthM) > 0)
            .map((rw, idx) => ({
              id: uid('srwing'),
              label: (rw.label || `Roof Wing ${idx + 1}`).trim(),
              roofShape: normalizeRoofShape(rw.roofShape),
              spanM: roundDim(rw.spanM, 8.0, 0.5),
              lengthM: roundDim(rw.lengthM, 12.0, 0.5),
              overhangM: roundDim(rw.overhangM, 0.6, 0),
              pitchDegrees:
                typeof rw.pitchDegrees === 'number' && rw.pitchDegrees > 0
                  ? Math.round(rw.pitchDegrees * 10) / 10
                  : null,
              sheetTypeGuess: normalizeSheetType(rw.sheetTypeGuess),
              isUnclearOrEstimated: Boolean(rw.isUnclearOrEstimated),
              note: rw.note || '',
            }))
        : [];

      const mappedMembers: SheetStructuralMemberItem[] = Array.isArray(data.structuralMembers)
        ? data.structuralMembers.map((sm, idx) => ({
            id: uid('ssm'),
            memberType: normalizeStructMemberType(sm.memberType),
            tag: (sm.tag || `M${idx + 1}`).trim(),
            label: (sm.label || `Structural Member ${idx + 1}`).trim(),
            scopeTag: (sm.scopeTag || sheetToRead.scopeTag).trim(),
            count: Math.max(1, Math.round(Number(sm.count) || 1)),
            lengthM: roundDim(sm.lengthM, 1.2, 0.1),
            widthM: roundDim(sm.widthM, 0.23, 0.1),
            depthOrThicknessM: roundDim(sm.depthOrThicknessM, 0.3, 0.05),
            rebarSummary: (sm.rebarSummary || '4Y16 + Y8@200').trim(),
            mainBarSize: normalizeMainBarSize(sm.mainBarSize),
            barsCount: Math.max(1, Math.round(Number(sm.barsCount) || 4)),
            stirrupBarSize: normalizeStirrupSize(sm.stirrupBarSize),
            stirrupSpacingMm: Math.max(75, Math.round(Number(sm.stirrupSpacingMm) || 200)),
            concreteMixLabel: (sm.concreteMixLabel || '1:2:4').trim(),
            isUnclearOrEstimated: Boolean(sm.isUnclearOrEstimated),
            note: sm.note || '',
          }))
        : [];

      const mappedFinishes: SheetFinishSpecItem[] = Array.isArray(data.finishesSpecs)
        ? data.finishesSpecs.map((fs, idx) => ({
            id: uid('sfin'),
            finishTarget: normalizeFinishTarget(fs.finishTarget),
            areaScopeTag: (fs.areaScopeTag || sheetToRead.scopeTag).trim(),
            label: (fs.label || `Finish Spec ${idx + 1}`).trim(),
            specSummary: (fs.specSummary || 'Standard Finish').trim(),
            areaM2: nullablePositive(fs.areaM2),
            isUnclearOrEstimated: Boolean(fs.isUnclearOrEstimated),
            note: fs.note || '',
          }))
        : [];

      const detectedUnit =
        sheetToRead.unitOverride !== 'auto'
          ? sheetToRead.unitOverride
          : normalizeDrawingUnit(data.detectedUnit);

      const updatedPatch: Partial<DesignSheet> = {
        detectedUnit,
        unitConfidence:
          sheetToRead.unitOverride !== 'auto'
            ? 'high'
            : normalizeUnitConfidence(data.unitConfidence),
        unitConfidenceReason:
          typeof data.unitConfidenceReason === 'string' && data.unitConfidenceReason
            ? data.unitConfidenceReason
            : sheetToRead.unitOverride !== 'auto'
            ? `Extracted with user override (${sheetToRead.unitOverride}).`
            : 'Detected from dimension strings.',
        overallLengthM: nullablePositive(data.overallLengthM),
        overallWidthM: nullablePositive(data.overallWidthM),
        footprintAreaM2: nullablePositive(data.footprintAreaM2),
        footprintNote: typeof data.footprintNote === 'string' ? data.footprintNote : '',
        warnings: Array.isArray(data.warnings) ? data.warnings.map(String) : [],
        walls: mappedWalls,
        openings: mappedOpenings,
        heights: mappedHeights,
        roofWings: mappedWings,
        structuralMembers: mappedMembers,
        finishesSpecs: mappedFinishes,
        extractionStatus: 'extracted',
        extractionError: undefined,
        lastExtractedAt: new Date().toISOString(),
      };

      commitPlanReader((curr) => {
        const nextSheets = curr.sheets.map((s) =>
          s.id === sheetToRead.id ? { ...s, ...updatedPatch } : s
        );
        const rec = reconcileDesignSet(nextSheets, curr.unifiedTakeoff, true);
        return {
          ...curr,
          sheets: nextSheets,
          unifiedTakeoff: rec.unifiedTakeoff,
          reconciliationIssues: rec.issues,
          lastReconciledAt: rec.lastReconciledAt,
        };
      });
      return true;
    } catch (err: unknown) {
      updateSheetById(sheetToRead.id, {
        extractionStatus: 'error',
        extractionError:
          err instanceof Error ? err.message : 'Unexpected sheet extraction failure.',
      });
      return false;
    }
  };

  // Batch scan selection helpers
  const uploadableSheets = sheets.filter((s) => Boolean(s.imageDataUrl));
  const selectedForScanSheets = uploadableSheets.filter((s) => s.selectedForScan !== false);
  const selectedPendingSheets = selectedForScanSheets.filter(
    (s) => s.extractionStatus === 'idle' || s.extractionStatus === 'error'
  );
  const scanQueue =
    selectedPendingSheets.length > 0 ? selectedPendingSheets : selectedForScanSheets;

  const setSelectionMode = (mode: 'all' | 'pending' | 'none') => {
    commitPlanReader((curr) => ({
      ...curr,
      sheets: curr.sheets.map((s) => {
        if (mode === 'all') return { ...s, selectedForScan: true };
        if (mode === 'none') return { ...s, selectedForScan: false };
        return {
          ...s,
          selectedForScan: s.extractionStatus === 'idle' || s.extractionStatus === 'error',
        };
      }),
    }));
  };

  const handleExtractSelected = async () => {
    if (scanQueue.length === 0) return;
    setBatchProgress({ current: 0, total: scanQueue.length });
    let idx = 0;
    let successCount = 0;
    for (const s of scanQueue) {
      idx += 1;
      setBatchProgress({ current: idx, total: scanQueue.length });
      const freshSheet = planReaderRef.current.sheets.find((x) => x.id === s.id) ?? s;
      const ok = await extractSingleSheet(freshSheet);
      if (ok) successCount += 1;
    }
    setBatchProgress(null);
    if (successCount > 0) {
      const reconciledTotal = planReaderRef.current.unifiedTakeoff.length;
      setUploadNotice(
        `Extracted ${successCount} sheet${successCount === 1 ? '' : 's'} and reconciled ${reconciledTotal} takeoff items. Review the table or click "Apply to Estimate".`
      );
    }
  };

  const handleAddBlankSheet = () => {
    const num = sheets.length + 1;
    const newSheet = createDesignSheet(
      `Sheet ${num}`,
      'floor_plan',
      '1st Floor',
      `A-1${String(num).padStart(2, '0')}`,
      3.0
    );
    commitPlanReader((curr) => ({
      ...curr,
      sheets: [...curr.sheets, newSheet],
    }));
    setActiveSheetId(newSheet.id);
  };

  const handleDeleteSheet = (sheetId: string) => {
    void deleteSheetImages([sheetId]);
    if (sheets.length <= 1) {
      const resetSheet = createDesignSheet(
        'Ground Floor Plan',
        'floor_plan',
        'Ground Floor',
        'A-101',
        3.0
      );
      commitPlanReader((curr) => {
        const nextSheets = [resetSheet];
        const rec = reconcileDesignSet(nextSheets, curr.unifiedTakeoff, true);
        return {
          ...curr,
          sheets: nextSheets,
          unifiedTakeoff: rec.unifiedTakeoff,
          reconciliationIssues: rec.issues,
          lastReconciledAt: rec.lastReconciledAt,
        };
      });
      setActiveSheetId(resetSheet.id);
      return;
    }

    commitPlanReader((curr) => {
      const nextSheets = curr.sheets.filter((s) => s.id !== sheetId);
      const rec = reconcileDesignSet(nextSheets, curr.unifiedTakeoff, true);
      if (activeSheetId === sheetId && nextSheets[0]) {
        setActiveSheetId(nextSheets[0].id);
      }
      return {
        ...curr,
        sheets: nextSheets,
        unifiedTakeoff: rec.unifiedTakeoff,
        reconciliationIssues: rec.issues,
        lastReconciledAt: rec.lastReconciledAt,
      };
    });
  };

  const handleUnitRescale = (sheet: DesignSheet) => {
    if (sheet.unitOverride === 'auto' || sheet.detectedUnit === 'unknown') return;
    const factor = computeUnitRescaleFactor(sheet.detectedUnit, sheet.unitOverride);
    if (!factor) return;
    const rescaled: DesignSheet = {
      ...rescaleDesignSheet(sheet, factor),
      detectedUnit: sheet.unitOverride,
      unitConfidence: 'high',
      unitConfidenceReason: `Rescaled from ${sheet.detectedUnit} to ${sheet.unitOverride} (×${factor}).`,
    };
    commitPlanReader((curr) => {
      const nextSheets = curr.sheets.map((s) => (s.id === sheet.id ? rescaled : s));
      const rec = reconcileDesignSet(nextSheets, curr.unifiedTakeoff, true);
      return {
        ...curr,
        sheets: nextSheets,
        unifiedTakeoff: rec.unifiedTakeoff,
        reconciliationIssues: rec.issues,
        lastReconciledAt: rec.lastReconciledAt,
      };
    });
  };

  const openTakeoffReview = () => {
    if (extractedCount > 0 && planReaderRef.current.unifiedTakeoff.length === 0) {
      runReconciliation(true);
    }
    onNavigatePhase('takeoff_review');
  };

  const extractedCount = sheets.filter((s) => s.extractionStatus === 'extracted').length;
  const conflictCount = planReader.reconciliationIssues.filter(
    (i) => i.severity === 'conflict'
  ).length;
  const unifiedCount = planReader.unifiedTakeoff.length;

  const canRescaleActive =
    activeSheet.unitOverride !== 'auto' &&
    activeSheet.detectedUnit !== 'unknown' &&
    computeUnitRescaleFactor(activeSheet.detectedUnit, activeSheet.unitOverride) !== null;

  return (
    <div className="space-y-8">
      {/* Hidden File Inputs */}
      <input
        ref={batchFileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          void handleBatchFileUpload(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          void handleReplaceActiveSheetFile(e.target.files);
          e.target.value = '';
        }}
      />

      <PageHeader
        stepNum={stepNum}
        kicker="Drawing Upload & Vision"
        title="Design Set & AI Reader"
        description="Upload multi-page PDFs or architectural images—split pages cleanly, tag sheet types and floors, detect units automatically, and extract structural and wall data."
        metricLabel="Sheets Extracted"
        metricValue={`${extractedCount} / ${sheets.length}`}
        actions={
          <>
            <button
              type="button"
              onClick={handleAddBlankSheet}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Blank Sheet</span>
            </button>

            <button
              type="button"
              disabled={uploadBusy}
              onClick={() => batchFileInputRef.current?.click()}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {uploadBusy ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              ) : (
                <Upload className="w-4 h-4 text-amber-400" />
              )}
              <span>
                {pdfProgress
                  ? `Splitting p.${pdfProgress.pageNumber}/${pdfProgress.totalPages}...`
                  : uploadBusy
                  ? 'Rendering Pages...'
                  : 'Upload PDF / Sheets'}
              </span>
            </button>

            {scanQueue.length > 0 && (
              <button
                type="button"
                disabled={batchProgress !== null}
                onClick={() => void handleExtractSelected()}
                className="min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-amber-400 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {batchProgress ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      Extracting {batchProgress.current}/{batchProgress.total}...
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {selectedPendingSheets.length > 0
                        ? selectedPendingSheets.every((s) => s.extractionStatus === 'error')
                          ? `Retry Failed (${selectedPendingSheets.length})`
                          : `Extract Selected (${selectedPendingSheets.length})`
                        : `Re-Extract Selected (${selectedForScanSheets.length})`}
                    </span>
                  </>
                )}
              </button>
            )}
          </>
        }
      />

      {/* Offline Status & Quick Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
            <HardDrive className="w-4 h-4" />
            Page images &amp; extracted schedules auto-saved offline
          </span>
          {conflictCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={openTakeoffReview}
                className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                {conflictCount} conflict{conflictCount === 1 ? '' : 's'} flagged for review
              </button>
            </>
          )}
        </div>

        {(extractedCount > 0 || unifiedCount > 0) && (
          <button
            type="button"
            onClick={openTakeoffReview}
            className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <GitMerge className="w-4 h-4" />
            <span>Open Extracted Takeoff Review ({unifiedCount})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Upload Notice / Error Banner */}
      {uploadNotice && (
        <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 sm:px-5 text-sm text-amber-950 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {unifiedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUploadNotice(null);
                  openTakeoffReview();
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 dark:bg-amber-600 text-white text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Open Review Table
              </button>
            )}
            <button
              type="button"
              onClick={() => setUploadNotice(null)}
              className="text-xs sm:text-sm font-semibold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {uploadError && (
        <div className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 sm:px-5 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-rose-700 dark:text-rose-300 hover:underline cursor-pointer font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sheet Gallery & Batch Selection */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              1. Project Drawing Sheets ({sheets.length})
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {selectedForScanSheets.length} selected for batch AI extraction
            </p>
          </div>

          {uploadableSheets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => setSelectionMode('all')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectionMode('pending')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Select Pending
              </button>
              <button
                type="button"
                onClick={() => setSelectionMode('none')}
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sheets.map((s) => {
            const isSelected = s.id === activeSheet.id;
            const isCheckedForScan = s.selectedForScan !== false;
            const previewSrc = s.thumbnailDataUrl || s.imageDataUrl;

            return (
              <div
                key={s.id}
                onClick={() => setActiveSheetId(s.id)}
                className={`rounded-2xl border p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3.5 ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-slate-800 border-slate-900 dark:border-amber-500 text-white'
                    : 'bg-slate-50/50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                {/* Top Row: Scan Checkbox + Page Code + Delete */}
                <div className="flex items-center justify-between gap-2">
                  <label
                    className="inline-flex items-center gap-2.5 text-xs font-mono font-bold cursor-pointer min-w-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isCheckedForScan}
                      onChange={(e) =>
                        updateSheetById(s.id, { selectedForScan: e.target.checked })
                      }
                      className="accent-amber-500 w-4 h-4 cursor-pointer shrink-0"
                      aria-label={`Select ${s.title} for batch scan`}
                    />
                    <span
                      className={`truncate ${
                        isSelected ? 'text-amber-400' : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {s.sheetCode || 'SHEET'}
                      {s.sourcePdfPage ? ` · p.${s.sourcePdfPage}/${s.sourcePdfTotalPages}` : ''}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSheet(s.id);
                    }}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    title="Remove sheet"
                    aria-label={`Remove ${s.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Thumbnail + Quick Title / Tag */}
                <div className="flex items-start gap-3">
                  <div
                    className={`w-20 h-20 rounded-xl overflow-hidden border shrink-0 flex items-center justify-center ${
                      isSelected
                        ? 'border-slate-700 bg-slate-950'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {previewSrc ? (
                      <img
                        src={previewSrc}
                        alt={s.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileImage className="w-6 h-6 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={s.title}
                      onChange={(e) => updateSheetById(s.id, { title: e.target.value })}
                      aria-label="Page title"
                      className={`w-full min-h-[38px] px-2.5 rounded-lg border text-sm font-semibold truncate ${
                        isSelected
                          ? 'border-slate-700 bg-slate-950 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                      }`}
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={s.category}
                        onChange={(e) =>
                          updateSheetById(s.id, {
                            category: e.target.value as DesignSheetCategory,
                          })
                        }
                        aria-label="Sheet category"
                        className={`w-full min-h-[36px] px-2 rounded-lg border text-xs truncate ${
                          isSelected
                            ? 'border-slate-700 bg-slate-950 text-slate-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {(Object.keys(CATEGORY_LABELS) as DesignSheetCategory[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={SCOPE_PRESETS.includes(s.scopeTag) ? s.scopeTag : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            updateSheetById(s.id, { scopeTag: e.target.value });
                          }
                        }}
                        aria-label="Sheet level or scope"
                        className={`w-full min-h-[36px] px-2 rounded-lg border text-xs truncate ${
                          isSelected
                            ? 'border-slate-700 bg-slate-950 text-slate-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {SCOPE_PRESETS.map((sc) => (
                          <option key={sc} value={sc}>
                            {sc}
                          </option>
                        ))}
                        {!SCOPE_PRESETS.includes(s.scopeTag) && (
                          <option value="__custom__">{s.scopeTag}</option>
                        )}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Footer Status & Detected Unit */}
                <div
                  className={`flex items-center justify-between gap-2 text-xs pt-2.5 border-t ${
                    isSelected
                      ? 'border-slate-700 text-slate-300'
                      : 'border-slate-200/70 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {s.extractionStatus === 'extracting' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                        Scanning...
                      </>
                    ) : s.extractionStatus === 'extracted' ? (
                      <>
                        <CheckCircle2
                          className={`w-3.5 h-3.5 ${
                            isSelected
                              ? 'text-emerald-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        />
                        Extracted
                      </>
                    ) : s.extractionStatus === 'error' ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                        Error
                      </>
                    ) : s.imageDataUrl ? (
                      <>
                        <FileImage className="w-3.5 h-3.5 text-amber-500" />
                        {isCheckedForScan ? 'Queued' : 'Skipped'}
                      </>
                    ) : (
                      <span>No file</span>
                    )}
                  </span>

                  {s.detectedUnit !== 'unknown' && (
                    <span className="font-mono text-xs">
                      {s.detectedUnit} · {s.unitConfidence}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => batchFileInputRef.current?.click()}
            className="min-h-[160px] p-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 bg-slate-50/70 dark:bg-slate-900/50 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 text-slate-600 dark:text-slate-300 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <span className="text-sm font-semibold">Add PDF or Images</span>
            <span className="text-xs text-slate-400">Multi-page PDFs auto-split into sheets</span>
          </button>
        </div>
      </section>

      {/* Active Sheet Metadata & Unit Settings */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
              2. Active Sheet Metadata &amp; Drawing Units
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Editing metadata for <strong className="text-slate-900 dark:text-slate-100">{activeSheet.sheetCode} — {activeSheet.title}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDeleteSheet(activeSheet.id)}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove Sheet</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Sheet Code
            </label>
            <input
              type="text"
              value={activeSheet.sheetCode}
              onChange={(e) =>
                updateSheetById(activeSheet.id, { sheetCode: e.target.value })
              }
              placeholder="A-101"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Sheet Title
            </label>
            <input
              type="text"
              value={activeSheet.title}
              onChange={(e) =>
                updateSheetById(activeSheet.id, { title: e.target.value })
              }
              placeholder="Ground Floor Plan"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base font-semibold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Sheet Category
            </label>
            <select
              value={activeSheet.category}
              onChange={(e) =>
                updateSheetById(activeSheet.id, {
                  category: e.target.value as DesignSheetCategory,
                })
              }
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(CATEGORY_LABELS) as DesignSheetCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Level / Scope
            </label>
            {!customScopeMode ? (
              <select
                value={
                  SCOPE_PRESETS.includes(activeSheet.scopeTag)
                    ? activeSheet.scopeTag
                    : '__custom__'
                }
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setCustomScopeMode(true);
                  } else {
                    updateSheetById(activeSheet.id, { scopeTag: e.target.value });
                  }
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base text-slate-900 dark:text-slate-100"
              >
                {SCOPE_PRESETS.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
                <option value="__custom__">Custom Scope...</option>
              </select>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={activeSheet.scopeTag}
                  onChange={(e) =>
                    updateSheetById(activeSheet.id, { scopeTag: e.target.value })
                  }
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCustomScopeMode(false);
                    updateSheetById(activeSheet.id, { scopeTag: 'Ground Floor' });
                  }}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  title="Back to scope presets"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <DimensionInput
            id={`sheet-wall-h-${activeSheet.id}`}
            label="Fallback Wall Height"
            value={activeSheet.wallHeightM}
            unitSystem={unitSystem}
            min={0.5}
            max={10}
            onChange={(v: number) =>
              updateSheetById(activeSheet.id, { wallHeightM: v })
            }
          />

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Drawing Unit
            </label>
            <select
              value={activeSheet.unitOverride}
              onChange={(e) =>
                updateSheetById(activeSheet.id, {
                  unitOverride: e.target.value as DrawingUnit | 'auto',
                })
              }
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(UNIT_LABELS) as Array<DrawingUnit | 'auto'>)
                .filter((u) => u !== 'unknown')
                .map((u) => (
                  <option key={u} value={u}>
                    {u === 'auto'
                      ? activeSheet.detectedUnit !== 'unknown'
                        ? `Auto (${activeSheet.detectedUnit})`
                        : 'Auto Detect'
                      : UNIT_LABELS[u]}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {(activeSheet.detectedUnit !== 'unknown' || canRescaleActive) && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold text-xs ${
                  activeSheet.unitConfidence === 'high'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : activeSheet.unitConfidence === 'medium'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}
              >
                Unit: {activeSheet.detectedUnit.toUpperCase()} · {activeSheet.unitConfidence} confidence
              </span>
              {activeSheet.unitConfidenceReason && (
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {activeSheet.unitConfidenceReason}
                </span>
              )}
            </div>

            {canRescaleActive && (
              <button
                type="button"
                onClick={() => handleUnitRescale(activeSheet)}
                className="min-h-[40px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Scale className="w-4 h-4" />
                <span>
                  Rescale Extracted Values ({activeSheet.detectedUnit} → {activeSheet.unitOverride})
                </span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Active Sheet Drawing Preview & AI Reader Trigger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/60">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              3. Drawing Preview — {activeSheet.fileName || 'No File Uploaded Yet'}
            </h2>
            {activeSheet.pageInfo && (
              <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {activeSheet.pageInfo}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeSheet.imageDataUrl && (
              <button
                type="button"
                onClick={() =>
                  setLightboxImage({
                    url: activeSheet.imageDataUrl!,
                    title: `${activeSheet.sheetCode} — ${activeSheet.title}`,
                  })
                }
                className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Zoom</span>
              </button>
            )}
            <button
              type="button"
              disabled={uploadBusy}
              onClick={() => replaceFileInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 cursor-pointer"
            >
              <FileUp className="w-4 h-4" />
              <span>{activeSheet.imageDataUrl ? 'Replace File' : 'Choose File'}</span>
            </button>
          </div>
        </div>

        {activeSheet.imageDataUrl ? (
          <div className="p-5 sm:p-7 bg-slate-100 dark:bg-slate-950 flex flex-col gap-5">
            <div
              onClick={() =>
                setLightboxImage({
                  url: activeSheet.imageDataUrl!,
                  title: `${activeSheet.sheetCode} — ${activeSheet.title}`,
                })
              }
              className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white cursor-zoom-in"
            >
              <img
                src={activeSheet.imageDataUrl}
                alt={activeSheet.title}
                className="w-full max-h-[460px] object-contain mx-auto"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={activeSheet.extractionStatus === 'extracting'}
                onClick={() => void extractSingleSheet(activeSheet)}
                className="flex-1 min-w-[220px] min-h-[48px] px-5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:bg-amber-400 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {activeSheet.extractionStatus === 'extracting' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Reading {CATEGORY_LABELS[activeSheet.category]}...</span>
                  </>
                ) : activeSheet.extractionStatus === 'error' ? (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    <span>Retry AI Read</span>
                  </>
                ) : activeSheet.extractionStatus === 'extracted' ? (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    <span>Re-Read Active Sheet</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Read This Sheet with AI</span>
                  </>
                )}
              </button>

              {extractedCount > 0 && (
                <button
                  type="button"
                  onClick={openTakeoffReview}
                  className="min-h-[48px] px-5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm sm:text-base font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <GitMerge className="w-4 h-4 text-amber-400" />
                  <span>Review Reconciled Takeoff</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleBatchFileUpload(e.dataTransfer.files);
            }}
            className="p-10 text-center space-y-4 bg-slate-50/70 dark:bg-slate-950/60"
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Upload className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                Drop multi-page PDFs or drawing sheets here
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                PDF pages split automatically into high-legibility sheet cards across Plans, Sections, Elevations, Roof &amp; Schedules.
              </p>
            </div>
            <button
              type="button"
              disabled={uploadBusy}
              onClick={() => batchFileInputRef.current?.click()}
              className="min-h-[48px] px-5 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <FileUp className="w-4 h-4" />
              <span>Browse PDF / Image Files</span>
            </button>
          </div>
        )}

        {typeof navigator !== 'undefined' && navigator.onLine === false && (
          <div className="px-5 py-3 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Offline mode: saved page previews and extracted schedules stay editable offline.</span>
          </div>
        )}

        {activeSheet.extractionError && (
          <div className="px-5 py-4 bg-rose-50 dark:bg-rose-950/40 border-t border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-800 dark:text-rose-200">
            <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{activeSheet.extractionError}</span>
            </div>
            {activeSheet.imageDataUrl && (
              <button
                type="button"
                onClick={() => void extractSingleSheet(activeSheet)}
                className="min-h-[38px] px-3.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {activeSheet.warnings.length > 0 && (
          <div className="px-5 py-4 bg-amber-50/70 dark:bg-amber-950/30 border-t border-amber-200 dark:border-amber-800 space-y-1.5">
            <div className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Reader Notes &amp; Uncertainty Flags ({activeSheet.warnings.length})
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-amber-800 dark:text-amber-200/90">
              {activeSheet.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Full-Width Sheet Extracted Data Editor */}
      <div className="space-y-3">
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
          4. Extracted Sheet Data — {activeSheet.sheetCode} {activeSheet.title}
        </h2>
        <SheetDataEditor
          sheet={activeSheet}
          unitSystem={unitSystem}
          onUpdateSheet={(patch) => updateSheetById(activeSheet.id, patch)}
        />
      </div>

      {/* Zoom Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-5xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {lightboxImage.title}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Close zoom preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-950 max-h-[82vh] overflow-auto flex items-center justify-center">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
