import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileJson,
  FolderKanban,
  HardHat,
  Layers,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ScanLine,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  ConsolidatedMaterialRow,
  EstimablePhaseId,
  LineItemOverride,
  MasterBOQ,
  MaterialLineItem,
  PhaseEstimate,
  ProjectSetup,
  UnitSystem,
} from '../../types/estimation';
import {
  areaUnitLabel,
  formatCurrency,
  formatQuantity,
  m2ToDisplay,
} from '../../utils/units';
import { PageHeader } from '../PageHeader';

type BOQReportView = 'elemental' | 'shopping' | 'labor';
type WhatsAppMode = 'client_quote' | 'shopping_list';

interface MasterBOQPhaseProps {
  stepNum?: string;
  boq: MasterBOQ;
  setup: ProjectSetup;
  includedPhases: Record<string, boolean>;
  supplierNotes: Record<string, string>;
  footprintAreaM2: number;
  unitSystem: UnitSystem;
  onUpdateSetup: (updated: ProjectSetup) => void;
  onTogglePhaseIncluded: (phaseId: EstimablePhaseId) => void;
  onApplyPreset: (preset: Record<string, boolean>) => void;
  onOverrideItem: (itemId: string, override: LineItemOverride | null) => void;
  onUpdateConsolidatedRate: (row: ConsolidatedMaterialRow, newRate: number) => void;
  onUpdateSupplierNote: (mapKey: string, note: string) => void;
  onAddCustomPhase: () => void;
  onOpenProjects: () => void;
  onExportSingleJson: () => void;
  onOpenPriceBook: () => void;
  onOpenStandards: () => void;
  onOpenReset: () => void;
  onOpenPlanReader?: () => void;
  onOpenFoundation?: () => void;
}

export const MasterBOQPhase: React.FC<MasterBOQPhaseProps> = ({
  stepNum = '10',
  boq,
  setup,
  includedPhases,
  supplierNotes,
  footprintAreaM2,
  unitSystem,
  onUpdateSetup,
  onTogglePhaseIncluded,
  onApplyPreset,
  onOverrideItem,
  onUpdateConsolidatedRate,
  onUpdateSupplierNote,
  onAddCustomPhase,
  onOpenProjects,
  onExportSingleJson,
  onOpenPriceBook,
  onOpenStandards,
  onOpenReset,
  onOpenPlanReader,
  onOpenFoundation,
}) => {
  const [activeView, setActiveView] = useState<BOQReportView>('elemental');
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({
    foundation: true,
    frame: true,
    walls: true,
    roof: true,
    finishes: true,
  });
  const [whatsappMode, setWhatsappMode] = useState<WhatsAppMode>('client_quote');
  const [copied, setCopied] = useState(false);

  // View A inline editing
  const [editing, setEditing] = useState<{
    itemId: string;
    field: 'quantity' | 'unitRate';
    text: string;
  } | null>(null);

  // View B filters & inline rate editing
  const [shoppingSearch, setShoppingSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [editingConsolidated, setEditingConsolidated] = useState<{
    mapKey: string;
    text: string;
  } | null>(null);

  const sym = setup.currencySymbol;
  const materialOnlyConsolidated = useMemo(
    () => boq.consolidated.filter((r) => r.key !== 'labor'),
    [boq.consolidated]
  );

  const shoppingCategories = useMemo(() => {
    const cats = new Set<string>();
    for (const row of materialOnlyConsolidated) {
      cats.add(row.category);
    }
    return ['ALL', ...Array.from(cats)];
  }, [materialOnlyConsolidated]);

  const filteredShoppingRows = useMemo(() => {
    const q = shoppingSearch.trim().toLowerCase();
    return materialOnlyConsolidated.filter((row) => {
      if (selectedCategory !== 'ALL' && row.category !== selectedCategory) return false;
      if (!q) return true;
      const note = (supplierNotes[row.mapKey] || '').toLowerCase();
      return (
        row.name.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        note.includes(q)
      );
    });
  }, [materialOnlyConsolidated, selectedCategory, shoppingSearch, supplierNotes]);

  const filteredShoppingTotal = useMemo(
    () => filteredShoppingRows.reduce((s, r) => s + r.totalCost, 0),
    [filteredShoppingRows]
  );

  const totalOverheadsAndRisk =
    boq.wastageCost + boq.preliminariesCost + boq.contingencyCost + boq.profitCost;
  const baseMatShare = boq.grandTotal > 0 ? (boq.baseMaterialCost / boq.grandTotal) * 100 : 0;
  const laborShare = boq.grandTotal > 0 ? (boq.totalLaborCost / boq.grandTotal) * 100 : 0;
  const overheadShare = boq.grandTotal > 0 ? (totalOverheadsAndRisk / boq.grandTotal) * 100 : 0;

  const rawGrossFloorAreaM2 = Math.max(0, footprintAreaM2) * Math.max(1, setup.floors);
  const displayArea =
    rawGrossFloorAreaM2 > 0 ? m2ToDisplay(rawGrossFloorAreaM2, unitSystem, 0) : 0;
  const costPerDisplayArea =
    rawGrossFloorAreaM2 > 0 && displayArea > 0 ? boq.grandTotal / displayArea : 0;
  const directSubtotal = boq.totalMaterialCost + boq.totalLaborCost;
  const isZeroProject =
    boq.grandTotal === 0 &&
    materialOnlyConsolidated.length === 0 &&
    boq.tradeLaborBreakdown.length === 0;

  const toggleExpand = (phaseId: string) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  const setAllExpanded = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    for (const p of boq.allPhases) {
      next[p.phaseId] = expanded;
    }
    setExpandedPhases(next);
  };

  const startEdit = (item: MaterialLineItem, field: 'quantity' | 'unitRate') => {
    setEditing({
      itemId: item.id,
      field,
      text: String(field === 'quantity' ? item.totalQuantity : item.unitRate),
    });
  };

  const commitEdit = (item: MaterialLineItem) => {
    if (!editing || editing.itemId !== item.id) return;
    const val = parseFloat(editing.text);
    if (!Number.isNaN(val) && val >= 0) {
      onOverrideItem(item.id, {
        quantity:
          editing.field === 'quantity'
            ? val
            : item.isQuantityOverridden
            ? item.totalQuantity
            : undefined,
        unitRate:
          editing.field === 'unitRate'
            ? val
            : item.isRateOverridden
            ? item.unitRate
            : undefined,
      });
    }
    setEditing(null);
  };

  const commitConsolidatedRate = (row: ConsolidatedMaterialRow) => {
    if (!editingConsolidated || editingConsolidated.mapKey !== row.mapKey) return;
    const val = parseFloat(editingConsolidated.text);
    if (!Number.isNaN(val) && val >= 0) {
      onUpdateConsolidatedRate(row, val);
    }
    setEditingConsolidated(null);
  };

  const applyPresetQuote = (mode: 'full' | 'lintel' | 'substructure') => {
    const next: Record<string, boolean> = {};
    for (const p of boq.allPhases) {
      if (mode === 'full') {
        next[p.phaseId] = true;
      } else if (mode === 'lintel') {
        next[p.phaseId] =
          p.phaseId === 'foundation' || p.phaseId === 'frame' || p.phaseId === 'walls';
      } else {
        next[p.phaseId] = p.phaseId === 'foundation';
      }
    }
    onApplyPreset(next);
  };

  const generateClientQuoteText = () => {
    const lines: string[] = [];
    lines.push(`*${setup.companyName || 'BUILDQUANT PRO'}*`);
    lines.push(`*BILL OF QUANTITIES (CLIENT QUOTE)*`);
    lines.push(`Project: ${setup.projectName || 'Untitled Building Project'}`);
    if (setup.projectLocation) lines.push(`Location: ${setup.projectLocation}`);
    if (setup.clientName) lines.push(`Client: ${setup.clientName}`);
    lines.push(`Date: ${new Date().toLocaleDateString()}`);
    lines.push(`Scope: ${boq.phases.map((p) => p.title).join(', ') || 'None selected'}`);
    lines.push('');
    lines.push('*ELEMENTAL STAGE SUMMARY*');
    boq.phases.forEach((p, idx) => {
      lines.push(`${idx + 1}. ${p.title}: ${formatCurrency(p.phaseTotal, sym)}`);
      lines.push(
        `   (Materials: ${formatCurrency(p.materialSubtotal, sym)} | Labor: ${formatCurrency(p.laborCost, sym)})`
      );
    });
    lines.push('');
    lines.push('*FINANCIAL SUMMARY*');
    lines.push(`• Materials (incl. wastage): ${formatCurrency(boq.totalMaterialCost, sym)}`);
    lines.push(`• Artisan Labor (All Trades): ${formatCurrency(boq.totalLaborCost, sym)}`);
    if (setup.preliminariesPercent > 0) {
      lines.push(
        `• Preliminaries & Supervision (${setup.preliminariesPercent}%): ${formatCurrency(boq.preliminariesCost, sym)}`
      );
    }
    if (setup.contingencyPercent > 0) {
      lines.push(
        `• Contingency (${setup.contingencyPercent}%): ${formatCurrency(boq.contingencyCost, sym)}`
      );
    }
    if (setup.profitPercent > 0) {
      lines.push(
        `• Contractor Profit & Overheads (${setup.profitPercent}%): ${formatCurrency(boq.profitCost, sym)}`
      );
    }
    lines.push(`*GRAND TOTAL: ${formatCurrency(boq.grandTotal, sym)}*`);
    lines.push(
      `Rate / ${areaUnitLabel(unitSystem)}: ${formatCurrency(costPerDisplayArea, sym)}`
    );
    return lines.join('\n');
  };

  const generateShoppingListText = () => {
    const lines: string[] = [];
    lines.push(`*SITE MATERIAL SHOPPING SCHEDULE*`);
    lines.push(`Project: ${setup.projectName || 'Untitled Building Project'}`);
    if (setup.projectLocation) lines.push(`Location: ${setup.projectLocation}`);
    lines.push(`Date: ${new Date().toLocaleDateString()}`);
    lines.push('');

    const byCat = new Map<string, ConsolidatedMaterialRow[]>();
    for (const row of materialOnlyConsolidated) {
      const list = byCat.get(row.category) || [];
      list.push(row);
      byCat.set(row.category, list);
    }

    for (const [cat, rows] of byCat.entries()) {
      lines.push(`*${cat.toUpperCase()}*`);
      for (const r of rows) {
        const note = supplierNotes[r.mapKey]?.trim();
        const extra = [r.breakdownNote, note ? `Supplier: ${note}` : '']
          .filter(Boolean)
          .join(' | ');
        lines.push(
          `• ${r.name}: *${formatQuantity(r.totalQuantity, r.unit)}* @ ${formatCurrency(r.avgUnitRate, sym)} = ${formatCurrency(r.totalCost, sym)}${extra ? ` (${extra})` : ''}`
        );
      }
      lines.push('');
    }

    lines.push(`*TOTAL MATERIAL PROCUREMENT: ${formatCurrency(boq.totalMaterialCost, sym)}*`);
    lines.push(`(Artisan Labor across active stages: ${formatCurrency(boq.totalLaborCost, sym)})`);
    return lines.join('\n');
  };

  const handleCopyWhatsApp = async () => {
    const text =
      whatsappMode === 'client_quote' ? generateClientQuoteText() : generateShoppingListText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleExportCSV = () => {
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows: string[] = [];

    rows.push(
      [
        'SECTION',
        'STAGE / CATEGORY',
        'ITEM DESCRIPTION',
        'UNIT',
        'QTY',
        'MATERIAL RATE',
        'LABOR ALLOCATION',
        'TOTAL AMOUNT',
        'NOTES / SUPPLIER',
      ]
        .map(escape)
        .join(',')
    );

    for (const p of boq.phases) {
      for (const item of p.items) {
        const laborAlloc =
          p.materialSubtotal > 0 ? (item.totalCost / p.materialSubtotal) * p.laborCost : 0;
        rows.push(
          [
            'Elemental BOQ',
            p.title,
            item.name,
            item.unit,
            item.totalQuantity,
            Math.round(item.unitRate),
            Math.round(laborAlloc),
            Math.round(item.totalCost + laborAlloc),
            item.note || '',
          ]
            .map(escape)
            .join(',')
        );
      }
    }

    for (const r of materialOnlyConsolidated) {
      const note = [r.breakdownNote, supplierNotes[r.mapKey]].filter(Boolean).join(' | ');
      rows.push(
        [
          'Shopping Schedule',
          r.category,
          r.name,
          r.unit,
          r.totalQuantity,
          Math.round(r.avgUnitRate),
          0,
          Math.round(r.totalCost),
          note,
        ]
          .map(escape)
          .join(',')
      );
    }

    for (const t of boq.tradeLaborBreakdown) {
      rows.push(
        [
          'Trade Labor',
          t.label,
          'Skilled & Unskilled Artisan Labor',
          'lump sum',
          1,
          Math.round(t.materialBaseCost),
          Math.round(t.laborCost),
          Math.round(t.laborCost),
          `${t.sharePercent.toFixed(1)}% of total labor`,
        ]
          .map(escape)
          .join(',')
      );
    }

    rows.push(
      ['Summary', 'Direct Cost', 'Total Material Cost', '', '', '', '', Math.round(boq.totalMaterialCost), '']
        .map(escape)
        .join(',')
    );
    rows.push(
      ['Summary', 'Direct Cost', 'Total Artisan Labor', '', '', '', '', Math.round(boq.totalLaborCost), '']
        .map(escape)
        .join(',')
    );
    rows.push(
      [
        'Summary',
        'Overheads',
        `Preliminaries & Supervision (${setup.preliminariesPercent}%)`,
        '',
        '',
        '',
        '',
        Math.round(boq.preliminariesCost),
        '',
      ]
        .map(escape)
        .join(',')
    );
    rows.push(
      [
        'Summary',
        'Overheads',
        `Contingency (${setup.contingencyPercent}%)`,
        '',
        '',
        '',
        '',
        Math.round(boq.contingencyCost),
        '',
      ]
        .map(escape)
        .join(',')
    );
    rows.push(
      [
        'Summary',
        'Overheads',
        `Contractor Profit & Overhead (${setup.profitPercent}%)`,
        '',
        '',
        '',
        '',
        Math.round(boq.profitCost),
        '',
      ]
        .map(escape)
        .join(',')
    );
    rows.push(
      ['Summary', 'TOTAL', 'GRAND TOTAL ESTIMATE', '', '', '', '', Math.round(boq.grandTotal), '']
        .map(escape)
        .join(',')
    );

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(setup.projectName || 'buildquant-boq').replace(/[^a-z0-9]/gi, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderPhaseTable = (phase: PhaseEstimate) => {
    const isIncluded = includedPhases[phase.phaseId] !== false;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/80 border-y border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-left">
              <th className="py-3 px-4 sm:px-5 font-semibold">Item Description</th>
              <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap">Qty</th>
              <th className="py-3 px-2.5 font-semibold whitespace-nowrap">Unit</th>
              <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap">
                Mat. Rate
              </th>
              <th className="py-3 px-2.5 font-semibold text-right whitespace-nowrap hidden sm:table-cell">
                Labor Alloc.
              </th>
              <th className="py-3 px-4 sm:px-5 font-semibold text-right whitespace-nowrap">
                Total Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {phase.items.map((item) => {
              const itemLaborAlloc =
                phase.materialSubtotal > 0
                  ? (item.totalCost / phase.materialSubtotal) * phase.laborCost
                  : 0;
              const itemLaborUnitRate =
                item.totalQuantity > 0 ? itemLaborAlloc / item.totalQuantity : 0;
              const itemTotalAmount = item.totalCost + itemLaborAlloc;
              const isOverridden = item.isQuantityOverridden || item.isRateOverridden;

              return (
                <tr
                  key={item.id}
                  className={`${
                    isIncluded ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40' : 'opacity-55'
                  } transition-colors`}
                >
                  <td className="py-3 px-4 sm:px-5">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.name}
                    </div>
                    {(item.note || isOverridden) && (
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.note && <span>{item.note}</span>}
                        {isOverridden && (
                          <button
                            type="button"
                            onClick={() => onOverrideItem(item.id, null)}
                            className="no-print inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 font-semibold cursor-pointer"
                            title="Reset to calculated formula value"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset override
                          </button>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Editable Quantity */}
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums">
                    {editing?.itemId === item.id && editing.field === 'quantity' ? (
                      <input
                        type="number"
                        step="any"
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        onBlur={() => commitEdit(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(item);
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        className="w-24 text-right px-2 py-1 border border-amber-500 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item, 'quantity')}
                        className={`inline-flex items-center gap-1 hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer ${
                          item.isQuantityOverridden
                            ? 'text-amber-700 dark:text-amber-400 font-bold'
                            : 'text-slate-900 dark:text-slate-100 font-semibold'
                        }`}
                        title="Click to override quantity"
                      >
                        {formatQuantity(item.totalQuantity, item.unit).replace(` ${item.unit}`, '')}
                        <Pencil className="no-print w-3 h-3 opacity-40" />
                      </button>
                    )}
                  </td>

                  <td className="py-3 px-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {item.unit}
                  </td>

                  {/* Editable Material Rate */}
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {editing?.itemId === item.id && editing.field === 'unitRate' ? (
                      <input
                        type="number"
                        step="any"
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                        onBlur={() => commitEdit(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(item);
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        className="w-28 text-right px-2 py-1 border border-amber-500 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(item, 'unitRate')}
                        className={`inline-flex items-center gap-1 hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer ${
                          item.isRateOverridden
                            ? 'text-amber-700 dark:text-amber-400 font-semibold'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                        title="Click to override material rate"
                      >
                        {formatCurrency(item.unitRate, sym)}
                        <Pencil className="no-print w-3 h-3 opacity-35" />
                      </button>
                    )}
                  </td>

                  {/* Labor Allocation */}
                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden sm:table-cell whitespace-nowrap">
                    <div>{formatCurrency(itemLaborAlloc, sym)}</div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      {formatCurrency(itemLaborUnitRate, sym)}/{item.unit}
                    </div>
                  </td>

                  {/* Total Amount */}
                  <td className="py-3 px-4 sm:px-5 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {formatCurrency(itemTotalAmount, sym)}
                    <div className="text-[11px] font-normal text-slate-400 dark:text-slate-500">
                      Mat: {formatCurrency(item.totalCost, sym)}
                    </div>
                  </td>
                </tr>
              );
            })}

            {phase.items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 px-5 text-center text-slate-400 dark:text-slate-500">
                  No active line items in this stage.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums text-xs sm:text-sm">
              <td
                colSpan={3}
                className="py-3.5 px-4 sm:px-5 font-sans font-bold text-slate-700 dark:text-slate-300"
              >
                Stage Subtotal ({phase.title})
              </td>
              <td className="py-3.5 px-2.5 text-right font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                {formatCurrency(phase.materialSubtotal, sym)}
              </td>
              <td className="py-3.5 px-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400 hidden sm:table-cell whitespace-nowrap">
                {formatCurrency(phase.laborCost, sym)} ({phase.laborPercent}%)
              </td>
              <td className="py-3.5 px-4 sm:px-5 text-right font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {formatCurrency(phase.phaseTotal, sym)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Formal Print-Only Letterhead */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-amber-700">
              {setup.companyName || 'BuildQuant Engineering & QS Services'}
            </div>
            {setup.companyTagline && (
              <div className="text-[11px] text-slate-500 mt-0.5">{setup.companyTagline}</div>
            )}
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-2">
              BILL OF QUANTITIES &amp; COST ESTIMATE
            </h1>
            <div className="text-sm font-semibold text-slate-800 mt-0.5">
              {setup.projectName || 'Building Construction Project'}
            </div>
          </div>
          <div className="text-right text-xs text-slate-600 space-y-0.5 shrink-0">
            <div>
              Date: <strong className="text-slate-900">{new Date().toLocaleDateString()}</strong>
            </div>
            <div>
              Client: <strong className="text-slate-900">{setup.clientName || '—'}</strong>
            </div>
            <div>
              Location: <strong className="text-slate-900">{setup.projectLocation || '—'}</strong>
            </div>
            <div>
              Scope:{' '}
              <strong className="text-slate-900">
                {setup.floors} Floor{setup.floors > 1 ? 's' : ''} ·{' '}
                {setup.structuralSystem === 'rc_frame' ? 'RC Frame' : 'Load-Bearing'}
              </strong>
            </div>
            <div className="pt-1 text-sm font-mono font-bold text-slate-900">
              Grand Total: {formatCurrency(boq.grandTotal, sym)}
            </div>
          </div>
        </div>
      </div>

      {/* Screen Header */}
      <div className="no-print">
        <PageHeader
          stepNum={stepNum}
          kicker="Quantity Surveying Suite"
          title="Master BOQ & Export"
          description="Elemental Bill of Quantities with phased client quote toggles, consolidated procurement shopping schedule, artisan labor breakdown, and print/WhatsApp/CSV exports."
          metricLabel="Grand Total Estimate"
          metricValue={formatCurrency(boq.grandTotal, sym)}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenProjects}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-transparent dark:border-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <FolderKanban className="w-4 h-4 text-amber-400" />
                <span>Projects</span>
              </button>
              <button
                type="button"
                onClick={onExportSingleJson}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer"
                title="Download Project JSON Backup"
              >
                <FileJson className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={onOpenPriceBook}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Price Book</span>
              </button>
              <button
                type="button"
                onClick={onOpenStandards}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Standards</span>
              </button>
              <button
                type="button"
                onClick={onOpenReset}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Quotation Letterhead Fields */}
      <section className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            Client Quotation Letterhead
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Customize your firm branding, client details, and site location for PDF printouts and WhatsApp quotes.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Company / QS Firm
            </label>
            <input
              type="text"
              value={setup.companyName}
              onChange={(e) => onUpdateSetup({ ...setup, companyName: e.target.value })}
              placeholder="Your Contracting Firm Ltd"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Firm Tagline / Reg. No
            </label>
            <input
              type="text"
              value={setup.companyTagline}
              onChange={(e) => onUpdateSetup({ ...setup, companyTagline: e.target.value })}
              placeholder="Civil & Building Engineers"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Project Title
            </label>
            <input
              type="text"
              value={setup.projectName}
              onChange={(e) => onUpdateSetup({ ...setup, projectName: e.target.value })}
              placeholder="e.g., 4-Bedroom Duplex - Bauchi"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Client Name
            </label>
            <input
              type="text"
              value={setup.clientName}
              onChange={(e) => onUpdateSetup({ ...setup, clientName: e.target.value })}
              placeholder="Client / Employer Name"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Site Location
            </label>
            <input
              type="text"
              value={setup.projectLocation}
              onChange={(e) => onUpdateSetup({ ...setup, projectLocation: e.target.value })}
              placeholder="e.g., GRA Bauchi"
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
        </div>
      </section>

      {/* Executive KPI Cards + Cost Split Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 print-flat">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Base Materials
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {formatCurrency(boq.baseMaterialCost, sym)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            + {formatCurrency(boq.wastageCost, sym)} wastage ={' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {formatCurrency(boq.totalMaterialCost, sym)}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 print-flat">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Artisan Labor (All Trades)
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-1.5">
            {formatCurrency(boq.totalLaborCost, sym)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {boq.tradeLaborBreakdown.length} active trade(s) · {laborShare.toFixed(1)}% of total
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 print-flat">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Prelims, Contingency &amp; Profit
          </div>
          <div className="font-mono text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1.5">
            {formatCurrency(
              boq.preliminariesCost + boq.contingencyCost + boq.profitCost,
              sym
            )}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Prelims {setup.preliminariesPercent}% · Cont {setup.contingencyPercent}% · Profit{' '}
            {setup.profitPercent}%
          </div>
        </div>

        <div className="bg-slate-900 dark:bg-slate-900 text-white rounded-2xl border border-slate-800 dark:border-amber-500/40 p-5 print-flat">
          <div className="text-xs font-medium text-slate-300">Grand Total BOQ Estimate</div>
          <div className="font-mono text-2xl font-bold text-amber-400 tabular-nums mt-1.5">
            {formatCurrency(boq.grandTotal, sym)}
          </div>
          <div className="text-xs text-slate-300 mt-1.5 tabular-nums">
            {displayArea > 0
              ? `≈ ${formatCurrency(costPerDisplayArea, sym)} / ${areaUnitLabel(unitSystem)} (${displayArea.toLocaleString('en-US')} ${areaUnitLabel(unitSystem)})`
              : `No building footprint entered yet (0 ${areaUnitLabel(unitSystem)})`}
          </div>
        </div>
      </section>

      {isZeroProject && (
        <section className="no-print bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Master BOQ Is Currently {formatCurrency(0, sym)}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              All building quantities start at zero so you never get inflated placeholder numbers. Scan your architectural or structural drawings, enter foundation dimensions, or load a sample template to generate your Bill of Quantities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenPlanReader && (
              <button
                type="button"
                onClick={onOpenPlanReader}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                <ScanLine className="w-4 h-4" />
                <span>Scan Design Set</span>
              </button>
            )}
            {onOpenFoundation && (
              <button
                type="button"
                onClick={onOpenFoundation}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <span>Enter Foundation</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenProjects}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <FolderKanban className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Sample Templates</span>
            </button>
          </div>
        </section>
      )}

      {/* Proportional Cost Allocation Bar */}
      <section className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            Project Cost Distribution
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded-xs bg-slate-800 dark:bg-slate-400" />
              Base Materials ({baseMatShare.toFixed(1)}%)
            </span>
            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded-xs bg-emerald-600" />
              Artisan Labor ({laborShare.toFixed(1)}%)
            </span>
            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="w-3 h-3 rounded-xs bg-amber-500" />
              Wastage, Prelims, Risk &amp; Profit ({overheadShare.toFixed(1)}%)
            </span>
          </div>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
          <div
            className="h-full bg-slate-800 dark:bg-slate-400 transition-all"
            style={{ width: `${baseMatShare}%` }}
          />
          <div
            className="h-full bg-emerald-600 transition-all"
            style={{ width: `${laborShare}%` }}
          />
          <div
            className="h-full bg-amber-500 transition-all"
            style={{ width: `${overheadShare}%` }}
          />
        </div>
      </section>

      {/* Rich Export Bar & Report View Switcher */}
      <section className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
        {/* Three Dedicated Report Views */}
        <div
          className="grid grid-cols-1 sm:inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1"
          role="tablist"
          aria-label="Master BOQ Report Views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'elemental'}
            onClick={() => setActiveView('elemental')}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeView === 'elemental'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>A. Elemental BOQ</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'shopping'}
            onClick={() => setActiveView('shopping')}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeView === 'shopping'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <ShoppingCart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>B. Shopping Schedule</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'labor'}
            onClick={() => setActiveView('labor')}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeView === 'labor'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <HardHat className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>C. Labor &amp; Margin</span>
          </button>
        </div>

        {/* Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 p-1">
            <select
              aria-label="WhatsApp export format"
              value={whatsappMode}
              onChange={(e) => setWhatsappMode(e.target.value as WhatsAppMode)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200 px-2.5 py-2 focus:outline-none cursor-pointer"
            >
              <option value="client_quote" className="dark:bg-slate-900">
                Client Quote
              </option>
              <option value="shopping_list" className="dark:bg-slate-900">
                Site Shopping List
              </option>
            </select>
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy WhatsApp'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
        </div>
      </section>

      {/* VIEW A: ELEMENTAL BILL OF QUANTITIES */}
      {activeView === 'elemental' && (
        <div className="space-y-5">
          {/* Phased Quote Toggles Bar */}
          <div className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 mr-1">
                Quote Scope:
              </span>
              <button
                type="button"
                onClick={() => applyPresetQuote('full')}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300 dark:hover:border-amber-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Full Turnkey
              </button>
              <button
                type="button"
                onClick={() => applyPresetQuote('lintel')}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300 dark:hover:border-amber-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Foundation to Lintel
              </button>
              <button
                type="button"
                onClick={() => applyPresetQuote('substructure')}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:border-amber-300 dark:hover:border-amber-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Substructure Only
              </button>
              <button
                type="button"
                onClick={onAddCustomPhase}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950/80 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Custom Stage</span>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAllExpanded(true)}
                className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 px-2.5 py-1.5 cursor-pointer"
              >
                Expand All
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                type="button"
                onClick={() => setAllExpanded(false)}
                className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 px-2.5 py-1.5 cursor-pointer"
              >
                Collapse All
              </button>
            </div>
          </div>

          {/* Elemental Stage Cards */}
          {boq.allPhases.map((phase, idx) => {
            const isIncluded = includedPhases[phase.phaseId] !== false;
            const isExpanded = Boolean(expandedPhases[phase.phaseId]);

            return (
              <div
                key={phase.phaseId}
                className={`bg-white dark:bg-slate-900 rounded-2xl border transition-colors overflow-hidden print-flat ${
                  isIncluded
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-65 no-print'
                }`}
              >
                <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isIncluded}
                      onChange={() => onTogglePhaseIncluded(phase.phaseId)}
                      aria-label={`Include ${phase.title} in BOQ`}
                      className="no-print w-4 h-4 rounded border-slate-300 accent-amber-600 cursor-pointer shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => toggleExpand(phase.phaseId)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-mono font-bold text-amber-700 dark:text-amber-400">
                          BILL {idx + 1}
                        </span>
                        <span className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                          {phase.title}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                          ({phase.items.length} item{phase.items.length === 1 ? '' : 's'})
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        Materials: {formatCurrency(phase.materialSubtotal, sym)} · Labor (
                        {phase.laborPercent}%): {formatCurrency(phase.laborCost, sym)}
                      </div>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div
                        className={`font-mono text-base sm:text-lg font-bold tabular-nums ${
                          isIncluded
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'line-through text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {formatCurrency(phase.phaseTotal, sym)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleExpand(phase.phaseId)}
                      className="no-print min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label={`Toggle ${phase.title} items`}
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className={isExpanded ? 'block' : 'hidden print-only'}>
                  {renderPhaseTable(phase)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW B: CONSOLIDATED MATERIAL SHOPPING SCHEDULE */}
      {activeView === 'shopping' && (
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print-flat">
          <div className="p-5 sm:px-7 border-b border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  Consolidated Material Shopping Schedule
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Combines identical materials across all active stages. Tap any unit price to edit rates live or log supplier notes.
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Showing {filteredShoppingRows.length} of {materialOnlyConsolidated.length} items
                </div>
                <div className="font-mono text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                  {formatCurrency(filteredShoppingTotal, sym)}
                </div>
              </div>
            </div>

            {/* Category Filters & Search */}
            <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                {shoppingCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                      selectedCategory === cat
                        ? 'bg-slate-900 dark:bg-amber-600 text-white border-slate-900 dark:border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Materials' : cat}
                  </button>
                ))}
              </div>

              <div className="relative shrink-0">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shoppingSearch}
                  onChange={(e) => setShoppingSearch(e.target.value)}
                  placeholder="Search cement, Y16, tile, supplier..."
                  className="w-full md:w-72 min-h-[44px] pl-9 pr-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-left">
                  <th className="py-3 px-5 font-semibold">Material Description</th>
                  <th className="py-3 px-3 font-semibold hidden md:table-cell">Category</th>
                  <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Total Qty
                  </th>
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">Unit</th>
                  <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Market Unit Rate
                  </th>
                  <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Total Cost
                  </th>
                  <th className="py-3 px-5 font-semibold min-w-[200px]">Supplier / Site Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredShoppingRows.map((row) => {
                  const isEditingRate = editingConsolidated?.mapKey === row.mapKey;
                  const noteVal = supplierNotes[row.mapKey] || '';
                  return (
                    <tr
                      key={row.mapKey}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.name}
                        </div>
                        {row.breakdownNote && (
                          <div className="text-xs text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                            {row.breakdownNote}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400 hidden md:table-cell whitespace-nowrap">
                        {row.category}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatQuantity(row.totalQuantity, row.unit).replace(` ${row.unit}`, '')}
                      </td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {row.unit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {isEditingRate ? (
                          <input
                            type="number"
                            step="any"
                            autoFocus
                            value={editingConsolidated.text}
                            onChange={(e) =>
                              setEditingConsolidated({
                                ...editingConsolidated,
                                text: e.target.value,
                              })
                            }
                            onBlur={() => commitConsolidatedRate(row)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitConsolidatedRate(row);
                              if (e.key === 'Escape') setEditingConsolidated(null);
                            }}
                            className="w-28 text-right px-2 py-1 border border-amber-500 rounded-lg bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingConsolidated({
                                mapKey: row.mapKey,
                                text: String(Math.round(row.avgUnitRate * 100) / 100),
                              })
                            }
                            className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200 hover:text-amber-700 dark:hover:text-amber-400 font-medium cursor-pointer"
                            title="Edit unit rate across project & Price Book"
                          >
                            {formatCurrency(row.avgUnitRate, sym)}
                            <Pencil className="no-print w-3 h-3 opacity-40" />
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatCurrency(row.totalCost, sym)}
                      </td>
                      <td className="py-2.5 px-5">
                        <input
                          type="text"
                          value={noteVal}
                          onChange={(e) => onUpdateSupplierNote(row.mapKey, e.target.value)}
                          placeholder="Add supplier, brand, delivery note..."
                          className="no-print w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 focus:border-amber-500 focus:outline-none text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                        <span className="hidden print-only text-xs text-slate-600">
                          {noteVal || '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {filteredShoppingRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-slate-400 dark:text-slate-500"
                    >
                      No procurement materials match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 dark:bg-slate-950 text-white font-mono tabular-nums border-t border-slate-800">
                  <td colSpan={5} className="py-4 px-5 font-sans font-bold text-sm">
                    Total Procurement Cost (
                    {selectedCategory === 'ALL' && !shoppingSearch
                      ? 'All Active Material Stages'
                      : 'Filtered Selection'}
                    )
                  </td>
                  <td className="py-4 px-3 text-right font-bold text-base text-amber-400 whitespace-nowrap">
                    {formatCurrency(filteredShoppingTotal, sym)}
                  </td>
                  <td className="py-4 px-5 font-sans text-xs text-slate-300">
                    Artisan labor detailed in View C
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* VIEW C: LABOR BY TRADE, PRELIMINARIES, CONTINGENCY & PROFIT SUMMARY */}
      {activeView === 'labor' && (
        <div className="space-y-6">
          {/* Artisan Labor by Trade */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print-flat">
            <div className="p-5 sm:px-7 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  Artisan Labor Breakdown by Trade
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Skilled &amp; unskilled labor apportioned across active trades from stage labor percentages.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPriceBook}
                className="no-print inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap cursor-pointer"
              >
                Edit Labor % in Price Book →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-left">
                    <th className="py-3 px-5 font-semibold">Construction Trade</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                      Material Base
                    </th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                      Trade Labor
                    </th>
                    <th className="py-3 px-5 font-semibold text-right whitespace-nowrap">
                      Share %
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {boq.tradeLaborBreakdown.map((t) => (
                    <tr
                      key={t.trade}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 px-5">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {t.label}
                        </div>
                        <div className="w-full max-w-sm h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${Math.min(100, t.sharePercent)}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatCurrency(t.materialBaseCost, sym)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatCurrency(t.laborCost, sym)}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap">
                        {t.sharePercent.toFixed(1)}%
                      </td>
                    </tr>
                  ))}

                  {boq.tradeLaborBreakdown.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 px-5 text-center text-slate-400 dark:text-slate-500"
                      >
                        No artisan labor calculated yet — add quantities to any active stage.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900 dark:bg-slate-950 text-white font-mono tabular-nums border-t border-slate-800">
                    <td className="py-4 px-5 font-sans font-bold text-sm">
                      Total Artisan Labor (Active Stages)
                    </td>
                    <td className="py-4 px-3 text-right text-slate-300 whitespace-nowrap">
                      {formatCurrency(boq.totalMaterialCost, sym)}
                    </td>
                    <td className="py-4 px-3 text-right font-bold text-base text-amber-400 whitespace-nowrap">
                      {formatCurrency(boq.totalLaborCost, sym)}
                    </td>
                    <td className="py-4 px-5 text-right font-semibold text-emerald-400 whitespace-nowrap">
                      {boq.totalLaborCost > 0 ? '100.0%' : '0.0%'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Preliminaries, Risk & Profit Margins */}
          <section className="no-print bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                Preliminaries, Contingency &amp; Contractor Margin
              </h2>
              <button
                type="button"
                onClick={onOpenStandards}
                className="text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Adjust Wastage Rules →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="space-y-2">
                <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <span>Preliminaries (%)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatCurrency(boq.preliminariesCost, sym)}
                  </span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={setup.preliminariesPercent}
                  onChange={(e) =>
                    onUpdateSetup({
                      ...setup,
                      preliminariesPercent: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Hoarding, site store, setting out, site supervision &amp; water/power.
                </p>
              </div>

              <div className="space-y-2">
                <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <span>Contingency (%)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatCurrency(boq.contingencyCost, sym)}
                  </span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={setup.contingencyPercent}
                  onChange={(e) =>
                    onUpdateSetup({
                      ...setup,
                      contingencyPercent: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unforeseen ground/price variations on direct construction cost.
                </p>
              </div>

              <div className="space-y-2">
                <label className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-300">
                  <span>Profit &amp; Overheads (%)</span>
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatCurrency(boq.profitCost, sym)}
                  </span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={setup.profitPercent}
                  onChange={(e) =>
                    onUpdateSetup({
                      ...setup,
                      profitPercent: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Applied on (Direct Cost + Preliminaries + Contingency).
                </p>
              </div>
            </div>
          </section>

          {/* Financial Reconciliation Summary */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden print-flat">
            <div className="px-5 sm:px-7 py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Executive Financial Reconciliation
              </h3>
            </div>
            <div className="p-5 sm:p-7 space-y-3 text-sm">
              <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                <span>Net Base Material Cost</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatCurrency(boq.baseMaterialCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                <span>Material Wastage Allowance (by trade rules)</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatCurrency(boq.wastageCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-t border-slate-100 dark:border-slate-800 font-semibold text-slate-800 dark:text-slate-200">
                <span>A. Total Material Procurement</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(boq.totalMaterialCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <span>B. Total Artisan Labor (All Trades)</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(boq.totalLaborCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-3 border-y border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 px-3 rounded-xl font-bold text-slate-900 dark:text-slate-100">
                <span>Direct Construction Cost (A + B)</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(directSubtotal, sym)}
                </span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                <span>Preliminaries &amp; Supervision ({setup.preliminariesPercent}%)</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(boq.preliminariesCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                <span>Contingency Allowance ({setup.contingencyPercent}%)</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(boq.contingencyCost, sym)}
                </span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                <span>Contractor Profit &amp; Overheads ({setup.profitPercent}%)</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(boq.profitCost, sym)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-4 mt-2 border-t-2 border-slate-900 dark:border-slate-700 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                <span>GRAND TOTAL TENDER SUM</span>
                <span className="font-mono text-xl sm:text-2xl text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatCurrency(boq.grandTotal, sym)}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Formal Print-Only Grand Summary & Dual Signature Block */}
      <div className="hidden print-only mt-8 pt-4 border-t-2 border-slate-900 print-break-inside-avoid">
        <div className="flex justify-between items-start gap-6 mb-8">
          <div className="text-xs text-slate-600 max-w-md space-y-1">
            <div className="font-bold text-slate-900">Notes &amp; Tender Conditions</div>
            <p>1. Quantities include engineering wastage allowances per active trade standards.</p>
            <p>
              2. Market rates reflect current prices at time of preparation and are subject to market validity.
            </p>
          </div>
          <div className="w-72 text-xs space-y-1 border border-slate-300 rounded p-3">
            <div className="flex justify-between">
              <span>Total Materials:</span>
              <span className="font-mono font-semibold">
                {formatCurrency(boq.totalMaterialCost, sym)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Artisan Labor:</span>
              <span className="font-mono font-semibold">
                {formatCurrency(boq.totalLaborCost, sym)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Prelims ({setup.preliminariesPercent}%):</span>
              <span className="font-mono">{formatCurrency(boq.preliminariesCost, sym)}</span>
            </div>
            <div className="flex justify-between">
              <span>Contingency ({setup.contingencyPercent}%):</span>
              <span className="font-mono">{formatCurrency(boq.contingencyCost, sym)}</span>
            </div>
            <div className="flex justify-between">
              <span>Profit ({setup.profitPercent}%):</span>
              <span className="font-mono">{formatCurrency(boq.profitCost, sym)}</span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-slate-900 font-bold text-sm">
              <span>GRAND TOTAL:</span>
              <span className="font-mono">{formatCurrency(boq.grandTotal, sym)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-10 pt-6 text-xs text-slate-700">
          <div>
            <div className="font-bold text-slate-900 mb-6">
              Prepared By (Quantity Surveyor / Contractor):
            </div>
            <div className="border-t border-slate-400 pt-1.5 flex justify-between">
              <span>{setup.companyName || 'Contractor Signature'}</span>
              <span>Date: ____________</span>
            </div>
          </div>
          <div>
            <div className="font-bold text-slate-900 mb-6">
              Reviewed &amp; Approved By (Client / Employer):
            </div>
            <div className="border-t border-slate-400 pt-1.5 flex justify-between">
              <span>{setup.clientName || 'Client Signature'}</span>
              <span>Date: ____________</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
