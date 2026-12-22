import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { NavigationDrawer } from './components/NavigationDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PageFooterNav } from './components/PageFooterNav';
import { PhaseNav } from './components/PhaseNav';
import { ProjectManagerModal } from './components/ProjectManagerModal';
import { ResetModal } from './components/ResetModal';
import { StandardsDrawer } from './components/StandardsDrawer';
import { CustomPhaseView } from './components/phases/CustomPhaseView';
import { FinishesMEPPhase } from './components/phases/FinishesMEPPhase';
import { FoundationPhase } from './components/phases/FoundationPhase';
import { FrameSlabPhase } from './components/phases/FrameSlabPhase';
import { MasterBOQPhase } from './components/phases/MasterBOQPhase';
import { PlanReaderPhase } from './components/phases/PlanReaderPhase';
import { PriceBookPhase } from './components/phases/PriceBookPhase';
import { RoofPhase } from './components/phases/RoofPhase';
import { SetupPhase } from './components/phases/SetupPhase';
import { TakeoffReviewPhase } from './components/phases/TakeoffReviewPhase';
import { WallsPhase } from './components/phases/WallsPhase';
import { usePersistentState } from './hooks/usePersistentState';
import { useProjectLibrary } from './hooks/useProjectLibrary';
import { useTheme } from './hooks/useTheme';
import { buildOrderedPages, getNeighborPages } from './utils/pageNavigation';
import { applyPlanTakeoffToState } from './utils/planApply';
import type {
  ConsolidatedMaterialRow,
  CustomPhase,
  LineItemOverride,
  PhaseId,
  PriceBook,
  WallFloorConfig,
} from './types/estimation';
import {
  calculateAutoPaintAreas,
  calculateAutoPlasterArea,
  calculateCustomPhase,
  calculateFinishesPhase,
  calculateFoundationFootprintM2,
  calculateFoundationPhase,
  calculateFramePhase,
  calculateFrameScheduleSummary,
  calculateMasterBOQ,
  calculateRoofPhase,
  calculateSubstructureBreakdown,
  calculateWallsPhase,
  calculateWallsTotals,
  isFramePhaseVisible,
} from './utils/calculator';
import {
  createBlankAppState,
  createCustomPhase,
  createDefaultWallFloor,
  uid,
} from './utils/defaults';

const FLOOR_NAMES = [
  'Ground Floor',
  'First Floor',
  'Second Floor',
  'Third Floor',
  'Fourth Floor',
  'Fifth Floor',
];

function cloneFloorConfig(
  source: WallFloorConfig | undefined,
  newIndex: number
): WallFloorConfig {
  const stamp = `${Date.now()}-${newIndex}`;
  if (!source) {
    return {
      ...createDefaultWallFloor(newIndex, FLOOR_NAMES[newIndex] ?? `Floor ${newIndex + 1}`, false),
      id: `floor-${stamp}`,
    };
  }
  return {
    ...source,
    id: `floor-${stamp}`,
    label: FLOOR_NAMES[newIndex] ?? `Floor ${newIndex + 1}`,
    segments: source.segments.map((seg) => ({
      ...seg,
      id: uid('wseg'),
    })),
    openings: source.openings.map((op) => ({
      ...op,
      id: uid('op'),
    })),
  };
}

export default function App() {
  const [state, setState] = usePersistentState();
  const { theme, toggleTheme } = useTheme();
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isStandardsOpen, setIsStandardsOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);

  const showFramePhase = isFramePhaseVisible(state.setup);

  useEffect(() => {
    if (!showFramePhase && state.activePhase === 'frame') {
      setState((prev) => ({ ...prev, activePhase: 'foundation' }));
    }
  }, [showFramePhase, state.activePhase, setState]);

  const foundationEst = useMemo(() => calculateFoundationPhase(state), [state]);
  const frameEst = useMemo(() => calculateFramePhase(state), [state]);
  const wallsEst = useMemo(() => calculateWallsPhase(state), [state]);
  const roofEst = useMemo(() => calculateRoofPhase(state), [state]);
  const structuralCostForMEP = useMemo(
    () =>
      foundationEst.phaseTotal +
      (showFramePhase ? frameEst.phaseTotal : 0) +
      wallsEst.phaseTotal +
      roofEst.phaseTotal,
    [foundationEst, frameEst, wallsEst, roofEst, showFramePhase]
  );
  const finishesEst = useMemo(
    () => calculateFinishesPhase(state, structuralCostForMEP),
    [state, structuralCostForMEP]
  );
  const boq = useMemo(() => calculateMasterBOQ(state), [state]);
  const wallsSummary = useMemo(() => calculateWallsTotals(state), [state]);
  const paintAreas = useMemo(() => calculateAutoPaintAreas(state), [state]);
  const plasterInfo = useMemo(() => calculateAutoPlasterArea(state), [state]);
  const substructureData = useMemo(() => calculateSubstructureBreakdown(state), [state]);
  const frameScheduleData = useMemo(() => calculateFrameScheduleSummary(state), [state]);
  const footprintAreaM2 = useMemo(() => calculateFoundationFootprintM2(state), [state]);

  const projectLibrary = useProjectLibrary(state, boq.grandTotal, setState);

  const setActivePhase = (phase: PhaseId) => {
    setState((prev) => ({ ...prev, activePhase: phase }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateConsolidatedRate = (row: ConsolidatedMaterialRow, newRate: number) => {
    setState((prev) => {
      const nextPB: PriceBook = { ...prev.priceBook };
      const nextOverrides = { ...prev.overrides };
      let updatedPriceBook = false;

      if (row.key === 'sharp_sand') {
        if (nextPB.sharpSandMode === 'trip' && nextPB.sharpSandTripM3 > 0) {
          nextPB.sharpSandPerTrip = Math.round(newRate * nextPB.sharpSandTripM3);
        } else {
          nextPB.sharpSandPerM3 = newRate;
        }
        updatedPriceBook = true;
      } else if (row.key === 'plaster_sand') {
        if (nextPB.plasterSandMode === 'trip' && nextPB.plasterSandTripM3 > 0) {
          nextPB.plasterSandPerTrip = Math.round(newRate * nextPB.plasterSandTripM3);
        } else {
          nextPB.plasterSandPerM3 = newRate;
        }
        updatedPriceBook = true;
      } else if (row.key === 'granite') {
        if (nextPB.graniteMode === 'trip' && nextPB.graniteTripM3 > 0) {
          nextPB.granitePerTrip = Math.round(newRate * nextPB.graniteTripM3);
        } else {
          nextPB.granitePerM3 = newRate;
        }
        updatedPriceBook = true;
      } else if (row.key === 'roof_sheets') {
        if (nextPB.roofSheetMode === 'sheet') {
          nextPB.roofSheetPerSheet = newRate;
        } else {
          nextPB.roofSheetPerM2 = newRate;
        }
        updatedPriceBook = true;
      } else if (row.priceBookField && typeof nextPB[row.priceBookField] === 'number') {
        (nextPB[row.priceBookField] as number) = newRate;
        updatedPriceBook = true;
      }

      if (updatedPriceBook) {
        for (const id of row.itemIds) {
          const existing = nextOverrides[id];
          if (existing && existing.unitRate !== undefined) {
            if (existing.quantity !== undefined) {
              nextOverrides[id] = { quantity: existing.quantity };
            } else {
              delete nextOverrides[id];
            }
          }
        }
      } else {
        for (const id of row.itemIds) {
          nextOverrides[id] = {
            ...nextOverrides[id],
            unitRate: newRate,
          };
        }
      }

      return {
        ...prev,
        priceBook: nextPB,
        overrides: nextOverrides,
      };
    });
  };

  const handleUpdateSupplierNote = (mapKey: string, note: string) => {
    setState((prev) => {
      const next = { ...prev.supplierNotes };
      if (!note) {
        delete next[mapKey];
      } else {
        next[mapKey] = note;
      }
      return { ...prev, supplierNotes: next };
    });
  };

  const handleOverrideItem = (itemId: string, override: LineItemOverride | null) => {
    setState((prev) => {
      const next = { ...prev.overrides };
      if (override === null) {
        delete next[itemId];
      } else {
        next[itemId] = override;
      }
      return { ...prev, overrides: next };
    });
  };

  const handleSyncWastageToAll = (pct: number) => {
    setState((prev) => ({
      ...prev,
      setup: { ...prev.setup, wastagePercent: pct },
      standards: {
        ...prev.standards,
        wastageConcretePct: pct,
        wastageBlocksPct: pct,
        wastageRebarPct: pct,
        wastageTimberFormworkPct: pct,
        wastageRoofingPct: pct,
        wastageTilingPct: pct,
        wastagePaintCeilingPct: pct,
      },
    }));
  };

  const handleAddCustomPhase = () => {
    const newPhase = createCustomPhase(`External Works ${state.customPhases.length + 1}`);
    setState((prev) => ({
      ...prev,
      customPhases: [...prev.customPhases, newPhase],
      includedPhases: {
        ...prev.includedPhases,
        [newPhase.id]: true,
      },
      activePhase: newPhase.id,
    }));
  };

  const handleUpdateCustomPhase = (updated: CustomPhase) => {
    setState((prev) => ({
      ...prev,
      customPhases: prev.customPhases.map((cp) => (cp.id === updated.id ? updated : cp)),
    }));
  };

  const handleDeleteCustomPhase = (id: CustomPhase['id']) => {
    setState((prev) => {
      const nextCustom = prev.customPhases.filter((cp) => cp.id !== id);
      const nextInc = { ...prev.includedPhases };
      delete nextInc[id];
      return {
        ...prev,
        customPhases: nextCustom,
        includedPhases: nextInc,
        activePhase: prev.activePhase === id ? 'boq' : prev.activePhase,
      };
    });
  };

  const handleChangeSetup = (nextSetup: typeof state.setup) => {
    setState((prev) => {
      let nextFloors = [...prev.walls.floors];
      if (nextSetup.floors !== prev.setup.floors) {
        if (nextSetup.floors > nextFloors.length) {
          while (nextFloors.length < nextSetup.floors) {
            nextFloors.push(cloneFloorConfig(nextFloors[nextFloors.length - 1], nextFloors.length));
          }
        } else if (nextSetup.floors < nextFloors.length && nextSetup.floors >= 1) {
          nextFloors = nextFloors.slice(0, nextSetup.floors);
        }
      }
      return {
        ...prev,
        setup: nextSetup,
        walls: {
          ...prev.walls,
          floors: nextFloors,
        },
      };
    });
  };

  const handleDuplicateWallFloor = (sourceIndex: number) => {
    setState((prev) => {
      const source =
        prev.walls.floors[sourceIndex] ?? prev.walls.floors[prev.walls.floors.length - 1];
      const nextWallFloors = [
        ...prev.walls.floors,
        cloneFloorConfig(source, prev.walls.floors.length),
      ];
      const nextCount = nextWallFloors.length;
      return {
        ...prev,
        setup: {
          ...prev.setup,
          floors: nextCount,
          buildingType:
            nextCount > 1 && prev.setup.buildingType === 'bungalow'
              ? 'multi_story'
              : prev.setup.buildingType,
        },
        walls: {
          ...prev.walls,
          floors: nextWallFloors,
        },
      };
    });
  };

  const handleAddWallZone = (presetName?: string) => {
    setState((prev) => {
      const nextIdx = prev.walls.floors.length;
      const newZone = createDefaultWallFloor(nextIdx, presetName);
      if (presetName && presetName.toLowerCase().includes('fence')) {
        newZone.segments = [
          {
            id: uid('wseg-fence'),
            label: 'Perimeter Fence Wall',
            lengthM: 60,
            heightM: 2.4,
            blockType: '9inch_hollow',
            mortarMix: '1:6',
            lintelType: 'continuous_chain',
          },
        ];
        newZone.openings = [
          {
            id: uid('op-gate'),
            tag: 'G1',
            kind: 'door',
            label: 'Main Vehicular & Pedestrian Gate',
            widthM: 4.2,
            heightM: 2.4,
            count: 1,
          },
        ];
      }
      const nextWallFloors = [...prev.walls.floors, newZone];
      return {
        ...prev,
        walls: {
          ...prev.walls,
          floors: nextWallFloors,
        },
      };
    });
  };

  const handleRemoveWallFloor = (floorIndex: number) => {
    setState((prev) => {
      const nextWallFloors = prev.walls.floors.filter((_, i) => i !== floorIndex);
      return {
        ...prev,
        setup: {
          ...prev.setup,
          floors: Math.max(1, nextWallFloors.length),
        },
        walls: {
          ...prev.walls,
          floors: nextWallFloors,
        },
      };
    });
  };

  const handleResetInputsOnly = () => {
    setState((prev) => createBlankAppState(prev.priceBook, prev.standards, prev.unitSystem));
  };

  const handleFullReset = () => {
    setState(createBlankAppState());
  };

  const activeCustomPhase = state.customPhases.find((cp) => cp.id === state.activePhase);
  const orderedPages = useMemo(
    () => buildOrderedPages(showFramePhase, state.customPhases),
    [showFramePhase, state.customPhases]
  );
  const {
    currentIndex,
    current: currentPage,
    prev: prevPage,
    next: nextPage,
  } = useMemo(
    () => getNeighborPages(orderedPages, state.activePhase),
    [orderedPages, state.activePhase]
  );

  const uploadedPlanCount = state.planReader.sheets.filter(
    (s) =>
      Boolean(s.imageDataUrl) ||
      s.extractionStatus === 'extracted' ||
      s.walls.length > 0 ||
      s.structuralMembers.length > 0 ||
      s.roofWings.length > 0
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        unitSystem={state.unitSystem}
        onToggleUnit={(unit) => setState((prev) => ({ ...prev, unitSystem: unit }))}
        onOpenMenu={() => setIsMenuOpen(true)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        projectCount={projectLibrary.projects.length}
        onOpenPriceBook={() => setActivePhase('price_book')}
        onOpenStandards={() => setIsStandardsOpen(true)}
        onOpenReset={() => setIsResetOpen(true)}
        onJumpToBOQ={() => setActivePhase('boq')}
        grandTotal={boq.grandTotal}
        currencySymbol={state.setup.currencySymbol}
      />

      <PhaseNav
        pages={orderedPages}
        activePhase={currentPage.id}
        onSelectPhase={setActivePhase}
        onOpenMenu={() => setIsMenuOpen(true)}
        onAddCustomPhase={handleAddCustomPhase}
        includedPhases={state.includedPhases}
        boq={boq}
        currencySymbol={state.setup.currencySymbol}
        uploadedPlanCount={uploadedPlanCount}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-8">
        {currentPage.id === 'setup' && (
          <SetupPhase
            stepNum={currentPage.stepNum}
            setup={state.setup}
            footprintAreaM2={footprintAreaM2}
            unitSystem={state.unitSystem}
            boq={boq}
            onChangeSetup={handleChangeSetup}
            onSyncWastageToAll={handleSyncWastageToAll}
            onProceed={() => setActivePhase('foundation')}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
            onOpenPriceBook={() => setActivePhase('price_book')}
            onOpenStandards={() => setIsStandardsOpen(true)}
          />
        )}

        {currentPage.id === 'plan_reader' && (
          <PlanReaderPhase
            stepNum={currentPage.stepNum}
            planReader={state.planReader}
            unitSystem={state.unitSystem}
            onChange={(planReader) => setState((prev) => ({ ...prev, planReader }))}
            onNavigatePhase={setActivePhase}
          />
        )}

        {currentPage.id === 'takeoff_review' && (
          <TakeoffReviewPhase
            stepNum={currentPage.stepNum}
            planReader={state.planReader}
            unitSystem={state.unitSystem}
            showFramePhase={showFramePhase}
            onChange={(planReader) => setState((prev) => ({ ...prev, planReader }))}
            onApplyTakeoff={(scopeFilter) =>
              setState((prev) => applyPlanTakeoffToState(prev, scopeFilter))
            }
            onNavigatePhase={setActivePhase}
          />
        )}

        {currentPage.id === 'foundation' && (
          <FoundationPhase
            stepNum={currentPage.stepNum}
            foundation={state.foundation}
            standards={state.standards}
            steps={substructureData.steps}
            unitSystem={state.unitSystem}
            currencySymbol={state.setup.currencySymbol}
            estimate={foundationEst}
            onChange={(foundation) => setState((prev) => ({ ...prev, foundation }))}
            onOverrideItem={handleOverrideItem}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
          />
        )}

        {currentPage.id === 'frame' && showFramePhase && (
          <FrameSlabPhase
            stepNum={currentPage.stepNum}
            frame={state.frame}
            standards={state.standards}
            schedule={frameScheduleData.schedule}
            totalConcreteVolM3={frameScheduleData.totalConcVol}
            unitSystem={state.unitSystem}
            currencySymbol={state.setup.currencySymbol}
            estimate={frameEst}
            onChange={(frame) => setState((prev) => ({ ...prev, frame }))}
            onOverrideItem={handleOverrideItem}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
          />
        )}

        {currentPage.id === 'walls' && (
          <WallsPhase
            stepNum={currentPage.stepNum}
            walls={state.walls}
            standards={state.standards}
            wallsSummary={wallsSummary}
            unitSystem={state.unitSystem}
            currencySymbol={state.setup.currencySymbol}
            estimate={wallsEst}
            onChange={(walls) => setState((prev) => ({ ...prev, walls }))}
            onDuplicateFloor={handleDuplicateWallFloor}
            onAddZone={handleAddWallZone}
            onRemoveFloor={handleRemoveWallFloor}
            onOverrideItem={handleOverrideItem}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
          />
        )}

        {currentPage.id === 'roof' && (
          <RoofPhase
            stepNum={currentPage.stepNum}
            roof={state.roof}
            standards={state.standards}
            unitSystem={state.unitSystem}
            currencySymbol={state.setup.currencySymbol}
            estimate={roofEst}
            onChange={(roof) => setState((prev) => ({ ...prev, roof }))}
            onOverrideItem={handleOverrideItem}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
          />
        )}

        {currentPage.id === 'finishes' && (
          <FinishesMEPPhase
            stepNum={currentPage.stepNum}
            finishes={state.finishes}
            standards={state.standards}
            priceBook={state.priceBook}
            plasterInfo={plasterInfo}
            paintAreas={paintAreas}
            structuralCostForMEP={structuralCostForMEP}
            unitSystem={state.unitSystem}
            currencySymbol={state.setup.currencySymbol}
            estimate={finishesEst}
            onChange={(finishes) => setState((prev) => ({ ...prev, finishes }))}
            onOverrideItem={handleOverrideItem}
            onOpenPriceBook={() => setActivePhase('price_book')}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
          />
        )}

        {activeCustomPhase && currentPage.id === activeCustomPhase.id && (
          <CustomPhaseView
            stepNum={currentPage.stepNum}
            phase={activeCustomPhase}
            currencySymbol={state.setup.currencySymbol}
            estimate={calculateCustomPhase(activeCustomPhase, state)}
            onChange={handleUpdateCustomPhase}
            onDeletePhase={() => handleDeleteCustomPhase(activeCustomPhase.id)}
            onOverrideItem={handleOverrideItem}
          />
        )}

        {currentPage.id === 'price_book' && (
          <PriceBookPhase
            stepNum={currentPage.stepNum}
            priceBook={state.priceBook}
            currencySymbol={state.setup.currencySymbol}
            onUpdatePriceBook={(priceBook) => setState((prev) => ({ ...prev, priceBook }))}
          />
        )}

        {currentPage.id === 'boq' && (
          <MasterBOQPhase
            stepNum={currentPage.stepNum}
            boq={boq}
            setup={state.setup}
            includedPhases={state.includedPhases}
            supplierNotes={state.supplierNotes}
            footprintAreaM2={footprintAreaM2}
            unitSystem={state.unitSystem}
            onUpdateSetup={handleChangeSetup}
            onTogglePhaseIncluded={(phaseId) =>
              setState((prev) => ({
                ...prev,
                includedPhases: {
                  ...prev.includedPhases,
                  [phaseId]: !(prev.includedPhases[phaseId] !== false),
                },
              }))
            }
            onApplyPreset={(preset) =>
              setState((prev) => ({
                ...prev,
                includedPhases: preset,
              }))
            }
            onOverrideItem={handleOverrideItem}
            onUpdateConsolidatedRate={handleUpdateConsolidatedRate}
            onUpdateSupplierNote={handleUpdateSupplierNote}
            onAddCustomPhase={handleAddCustomPhase}
            onOpenProjects={() => setIsProjectsOpen(true)}
            onExportSingleJson={() => projectLibrary.exportSingleJson()}
            onOpenPriceBook={() => setActivePhase('price_book')}
            onOpenStandards={() => setIsStandardsOpen(true)}
            onOpenReset={() => setIsResetOpen(true)}
            onOpenPlanReader={() => setActivePhase('plan_reader')}
            onOpenFoundation={() => setActivePhase('foundation')}
          />
        )}

        <PageFooterNav
          currentIndex={currentIndex}
          totalPages={orderedPages.length}
          prevPage={prevPage}
          nextPage={nextPage}
          onSelectPage={(page) => setActivePhase(page.id)}
        />
      </main>

      <NavigationDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        pages={orderedPages}
        activePhase={currentPage.id}
        onSelectPhase={setActivePhase}
        includedPhases={state.includedPhases}
        boq={boq}
        currencySymbol={state.setup.currencySymbol}
        projectCount={projectLibrary.projects.length}
        onAddCustomPhase={handleAddCustomPhase}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenStandards={() => setIsStandardsOpen(true)}
        onOpenReset={() => setIsResetOpen(true)}
      />

      <ProjectManagerModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        projects={projectLibrary.projects}
        activeProjectId={projectLibrary.activeProjectId}
        onSwitchProject={projectLibrary.switchProject}
        onSaveAsNew={projectLibrary.saveCurrentAsNew}
        onDuplicateProject={projectLibrary.duplicateProject}
        onCreateFromPreset={projectLibrary.createFromPreset}
        onDeleteProject={projectLibrary.deleteProject}
        onExportSingleJson={projectLibrary.exportSingleJson}
        onExportLibraryJson={projectLibrary.exportLibraryJson}
        onImportJson={projectLibrary.importBackupJson}
      />

      <StandardsDrawer
        isOpen={isStandardsOpen}
        onClose={() => setIsStandardsOpen(false)}
        standards={state.standards}
        onUpdateStandards={(standards) => setState((prev) => ({ ...prev, standards }))}
      />

      <ResetModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        onResetInputsOnly={handleResetInputsOnly}
        onFullReset={handleFullReset}
      />

      <OfflineIndicator />
    </div>
  );
}
