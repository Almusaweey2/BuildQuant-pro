import type { CustomPhase, MasterBOQ, PhaseId } from '../types/estimation';

export interface PageDef {
  id: PhaseId;
  stepNum: string;
  shortTitle: string;
  title: string;
  subtitle: string;
}

export function buildOrderedPages(
  showFramePhase: boolean,
  customPhases: CustomPhase[]
): PageDef[] {
  const pages: PageDef[] = [
    {
      id: 'setup',
      stepNum: '01',
      shortTitle: 'Setup',
      title: 'Setup & Project Info',
      subtitle: 'Building type, structural system, floors, currency & wastage',
    },
    {
      id: 'plan_reader',
      stepNum: '02',
      shortTitle: 'Design Set',
      title: 'Design Set & AI Reader',
      subtitle: 'Upload PDFs or drawings, tag sheets & run AI extraction',
    },
    {
      id: 'takeoff_review',
      stepNum: '03',
      shortTitle: 'Takeoff Review',
      title: 'Extracted Takeoff Review',
      subtitle: 'Reconcile walls, openings, heights & apply to estimate',
    },
    {
      id: 'foundation',
      stepNum: '04',
      shortTitle: 'Foundation',
      title: 'Foundation',
      subtitle: 'Clearance, excavation, footings, blockwork & oversite slab',
    },
  ];

  if (showFramePhase) {
    pages.push({
      id: 'frame',
      stepNum: '05',
      shortTitle: 'Frame & Slab',
      title: 'Structural Frame & Slab',
      subtitle: 'RC columns, beams, suspended slabs, stairs & rebar',
    });
  }

  pages.push(
    {
      id: 'walls',
      stepNum: '06',
      shortTitle: 'Walls & Lintels',
      title: 'Walls & Lintels',
      subtitle: 'Wall segments by floor, opening deductions & lintels',
    },
    {
      id: 'roof',
      stepNum: '07',
      shortTitle: 'Roofing',
      title: 'Roofing',
      subtitle: 'Roof wings, timber/steel framing, sheets & accessories',
    },
    {
      id: 'finishes',
      stepNum: '08',
      shortTitle: 'Finishes & MEP',
      title: 'Finishes & MEP',
      subtitle: 'Plaster, tiling, ceiling, joinery, painting, electrical & plumbing',
    }
  );

  customPhases.forEach((cp, idx) => {
    pages.push({
      id: cp.id,
      stepNum: `C${idx + 1}`,
      shortTitle: cp.title || `Custom ${idx + 1}`,
      title: cp.title || `Custom Scope ${idx + 1}`,
      subtitle: cp.description || 'Custom external or specialist works stage',
    });
  });

  pages.push(
    {
      id: 'price_book',
      stepNum: String(pages.length + 1).padStart(2, '0'),
      shortTitle: 'Price Book',
      title: 'Market Price Book',
      subtitle: 'Editable material unit rates & stage labor percentages',
    },
    {
      id: 'boq',
      stepNum: String(pages.length + 2).padStart(2, '0'),
      shortTitle: 'Master BOQ',
      title: 'Master BOQ & Export',
      subtitle: 'Phased quote toggles, shopping list, WhatsApp & PDF export',
    }
  );

  // Re-number sequentially cleanly (keep custom phases integrated in order)
  return pages.map((page, index) => ({
    ...page,
    stepNum: String(index + 1).padStart(2, '0'),
  }));
}

export function getPageCost(id: PhaseId, boq: MasterBOQ): number | null {
  if (
    id === 'setup' ||
    id === 'plan_reader' ||
    id === 'takeoff_review' ||
    id === 'price_book'
  ) {
    return null;
  }
  if (id === 'boq') return boq.grandTotal;
  const found = boq.allPhases.find((p) => p.phaseId === id);
  return found ? found.phaseTotal : null;
}

export function getNeighborPages(
  pages: PageDef[],
  activePhase: PhaseId
): { currentIndex: number; current: PageDef; prev: PageDef | null; next: PageDef | null } {
  const idx = pages.findIndex((p) => p.id === activePhase);
  const safeIdx = idx >= 0 ? idx : 0;
  return {
    currentIndex: safeIdx,
    current: pages[safeIdx],
    prev: safeIdx > 0 ? pages[safeIdx - 1] : null,
    next: safeIdx < pages.length - 1 ? pages[safeIdx + 1] : null,
  };
}
