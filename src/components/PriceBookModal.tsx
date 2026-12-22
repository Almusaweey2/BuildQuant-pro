import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { PriceBook, RoofPricingMode, VolumePricingMode } from '../types/estimation';
import { DEFAULT_PRICE_BOOK } from '../utils/defaults';

interface PriceBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  priceBook: PriceBook;
  currencySymbol: string;
  onUpdatePriceBook: (updated: PriceBook) => void;
}

type CategoryTab = 'binders' | 'masonry' | 'timber' | 'finishes' | 'mep_labor';

export const PriceBookModal: React.FC<PriceBookModalProps> = ({
  isOpen,
  onClose,
  priceBook,
  currencySymbol,
  onUpdatePriceBook,
}) => {
  const [tab, setTab] = useState<CategoryTab>('binders');

  if (!isOpen) return null;

  const updateNum = (field: keyof PriceBook, raw: string) => {
    const val = parseFloat(raw);
    onUpdatePriceBook({
      ...priceBook,
      [field]: Number.isFinite(val) && val >= 0 ? val : 0,
    });
  };

  const renderRateInput = (label: string, field: keyof PriceBook, unitHint: string) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{label}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">{unitHint}</div>
      </div>
      <div className="relative w-full sm:w-44 shrink-0">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 dark:text-slate-400">
          {currencySymbol}
        </span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          value={priceBook[field] as number}
          onChange={(e) => updateNum(field, e.target.value)}
          className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-3 py-1.5 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
        />
      </div>
    </div>
  );

  const renderVolumeBlock = (
    title: string,
    modeField: 'sharpSandMode' | 'plasterSandMode' | 'graniteMode',
    m3Field: 'sharpSandPerM3' | 'plasterSandPerM3' | 'granitePerM3',
    tripField: 'sharpSandPerTrip' | 'plasterSandPerTrip' | 'granitePerTrip',
    capField: 'sharpSandTripM3' | 'plasterSandTripM3' | 'graniteTripM3'
  ) => {
    const mode = priceBook[modeField];
    const effRate =
      mode === 'trip'
        ? (priceBook[tripField] as number) / Math.max(0.5, (priceBook[capField] as number) || 6)
        : (priceBook[m3Field] as number);

    return (
      <div className="py-3 border-b border-slate-100 dark:border-slate-800 last:border-b-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{title}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Effective rate: {currencySymbol}{Math.round(effRate).toLocaleString('en-US')} / m³
            </div>
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onUpdatePriceBook({ ...priceBook, [modeField]: 'm3' as VolumePricingMode })}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                mode === 'm3'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Per m³
            </button>
            <button
              type="button"
              onClick={() => onUpdatePriceBook({ ...priceBook, [modeField]: 'trip' as VolumePricingMode })}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                mode === 'trip'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Per Tipper Trip
            </button>
          </div>
        </div>

        {mode === 'm3' ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400">Rate per cubic meter (m³)</span>
            <div className="relative w-44">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 dark:text-slate-400">
                {currencySymbol}
              </span>
              <input
                type="number"
                inputMode="decimal"
                value={priceBook[m3Field] as number}
                onChange={(e) => updateNum(m3Field, e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-3 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Tipper Trip Price ({currencySymbol})</label>
              <input
                type="number"
                inputMode="decimal"
                value={priceBook[tripField] as number}
                onChange={(e) => updateNum(tripField, e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Tipper Capacity (m³)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                value={priceBook[capField] as number}
                onChange={(e) => updateNum(capField, e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  const tabs: { id: CategoryTab; label: string }[] = [
    { id: 'binders', label: 'Cement & Sand' },
    { id: 'masonry', label: 'Blocks & Steel' },
    { id: 'timber', label: 'Timber & Roof' },
    { id: 'finishes', label: 'Finishes & Doors' },
    { id: 'mep_labor', label: 'MEP & Labor %' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4">
      <div className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              Market Price Book
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rates are saved offline and update all phase estimates immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close Price Book"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1 overflow-x-auto no-scrollbar py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-slate-900 dark:bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {tab === 'binders' && (
            <div>
              {renderRateInput('Portland Cement (50kg Bag)', 'cementBag50kg', 'Per 50kg bag')}
              {renderVolumeBlock(
                'Sharp Sand',
                'sharpSandMode',
                'sharpSandPerM3',
                'sharpSandPerTrip',
                'sharpSandTripM3'
              )}
              {renderVolumeBlock(
                'Plaster / Soft Sand',
                'plasterSandMode',
                'plasterSandPerM3',
                'plasterSandPerTrip',
                'plasterSandTripM3'
              )}
              {renderVolumeBlock(
                'Granite / Crushed Stone',
                'graniteMode',
                'granitePerM3',
                'granitePerTrip',
                'graniteTripM3'
              )}
              {renderRateInput('Site Clearance & Topsoil Stripping', 'siteClearancePerM2', 'Per m² cleared')}
              {renderRateInput('Excavation & Trenching', 'excavationPerM3', 'Per m³ excavated')}
              {renderRateInput('Hardcore / Laterite Backfill', 'hardcorePerM3', 'Per m³ compacted')}
              {renderRateInput('Anti-Termite Chemical Treatment', 'antiTermitePerLiter', 'Per liter (diluted / ready mix)')}
              {renderRateInput('DPM Polythene Membrane Roll', 'dpmRoll100m2', 'Per 100m² standard roll')}
              {renderRateInput('BRC Wire Mesh (A142 / Light)', 'brcMeshPerM2', 'Per m² floor slab mesh')}
            </div>
          )}

          {tab === 'masonry' && (
            <div>
              {renderRateInput('9" (225mm) Hollow Sandcrete Block', 'block9Inch', 'Per single block')}
              {renderRateInput('9" (225mm) Solid Sandcrete Block', 'block9InchSolid', 'Per single block')}
              {renderRateInput('6" (150mm) Hollow Sandcrete Block', 'block6Inch', 'Per single block')}
              {renderRateInput('5" (125mm) Sandcrete Block', 'block5Inch', 'Per single block')}
              {renderRateInput('Burnt / Clay Masonry Brick', 'brickUnit', 'Per single brick (~60/m²)')}
              {renderRateInput('Y20 High-Yield Iron Rod', 'ironY20', 'Per 12m standard length')}
              {renderRateInput('Y16 High-Yield Iron Rod', 'ironY16', 'Per 12m standard length')}
              {renderRateInput('Y12 High-Yield Iron Rod', 'ironY12', 'Per 12m standard length')}
              {renderRateInput('Y10 High-Yield Iron Rod', 'ironY10', 'Per 12m standard length')}
              {renderRateInput('Y8 Iron Rod (Links/Stirrups)', 'ironY8', 'Per 12m standard length')}
              {renderRateInput('Rebar Binding Wire (16G)', 'bindingWirePerKg', 'Per kg')}
              {renderRateInput('Galvanized Binding Wire (POP Ceiling)', 'galvBindingWireKg', 'Per kg')}
            </div>
          )}

          {tab === 'timber' && (
            <div>
              {renderRateInput('2×6 Hardwood Tie-Beam Timber', 'timber2x6', 'Per market length (3.6m / 4.8m)')}
              {renderRateInput('2×4 Hardwood / Softwood', 'timber2x4', 'Per market length')}
              {renderRateInput('2×3 Timber', 'timber2x3', 'Per market length')}
              {renderRateInput('2×2 Timber', 'timber2x2', 'Per market length')}
              {renderRateInput('Formwork Marine / Plywood Sheet', 'marineBoardSheet', 'Per 1.2m × 2.4m sheet')}
              {renderRateInput('Bamboo / Steel Decking Props', 'propUnitRate', 'Per prop unit (support/hire)')}
              {renderRateInput('Steel Truss Section (Rafters/Ties)', 'steelTruss6m', 'Per 6.0m standard length')}
              {renderRateInput('Steel Z-Purlin / Batten', 'steelPurlin6m', 'Per 6.0m standard length')}
              {renderRateInput('Steel Ceiling Channel / Furring', 'steelCeilingChannel3m', 'Per 3.0m length')}
              {renderRateInput('Ridge / Hip Cap', 'ridgeCapUnit', 'Per 1.8m length')}
              {renderRateInput('Valley Gutter (Concealed/Open)', 'valleyGutter3m', 'Per 3.0m length')}
              {renderRateInput('Roof Flashing / Apron Trim', 'flashing3m', 'Per 3.0m length')}
              {renderRateInput('Fascia Board', 'fasciaBoard36m', 'Per 3.6m (12ft) length')}
              {renderRateInput('Roofing Nails, Caps & EPDM Washers', 'roofingNailsKg', 'Per kg / pack')}

              <div className="py-3 border-t border-slate-100 dark:border-slate-800 mt-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">Roofing Sheets</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Effective:{' '}
                      {currencySymbol}
                      {Math.round(
                        priceBook.roofSheetMode === 'sheet'
                          ? priceBook.roofSheetPerSheet / Math.max(0.5, priceBook.roofSheetCoverageM2 || 1.8)
                          : priceBook.roofSheetPerM2
                      ).toLocaleString('en-US')}{' '}
                      / m²
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePriceBook({ ...priceBook, roofSheetMode: 'm2' as RoofPricingMode })
                      }
                      className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                        priceBook.roofSheetMode === 'm2'
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Per m²
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePriceBook({ ...priceBook, roofSheetMode: 'sheet' as RoofPricingMode })
                      }
                      className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                        priceBook.roofSheetMode === 'sheet'
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Per Sheet
                    </button>
                  </div>
                </div>

                {priceBook.roofSheetMode === 'm2' ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600 dark:text-slate-400">Rate per m²</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={priceBook.roofSheetPerM2}
                      onChange={(e) => updateNum('roofSheetPerM2', e.target.value)}
                      className="w-44 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-slate-100"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Price per Sheet ({currencySymbol})</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={priceBook.roofSheetPerSheet}
                        onChange={(e) => updateNum('roofSheetPerSheet', e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Effective Cover / Sheet (m²)</label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        value={priceBook.roofSheetCoverageM2}
                        onChange={(e) => updateNum('roofSheetCoverageM2', e.target.value)}
                        className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'finishes' && (
            <div>
              {renderRateInput('Floor Tiles', 'floorTileCarton', 'Per carton')}
              {renderRateInput('Wall Tiles', 'wallTileCarton', 'Per carton')}
              {renderRateInput('Skirting Tiles', 'skirtingTileM2', 'Per m²')}
              {renderRateInput('Granite Stair Steps & Risers', 'graniteStepM2', 'Per m² cut & polished')}
              {renderRateInput('Tile Adhesive', 'tileAdhesiveBag', 'Per 20kg bag')}
              {renderRateInput('White Cement / Tile Grout', 'whiteCementGroutKg', 'Per kg')}
              {renderRateInput('POP Plaster Bag', 'popPlasterBag', 'Per 25kg bag')}
              {renderRateInput('POP Casting Fibre', 'popFibreRoll', 'Per roll')}
              {renderRateInput('PVC Ceiling Strips / Acoustic Panel', 'pvcAcousticPanel', 'Per 2.88m² pack/panel')}
              {renderRateInput('PVC Cornice Moulding', 'pvcCornice3m', 'Per 3.0m length')}
              {renderRateInput('Ceiling Wall Angle Trim', 'wallAngle3m', 'Per 3.0m length')}
              {renderRateInput('Gypsum / Acoustic Board Sheet', 'gypsumBoardSheet', 'Per 1.2m × 2.4m board')}
              {renderRateInput('Wall Primer / Undercoat (20L)', 'paintPrimerDrum20L', 'Per 20L drum')}
              {renderRateInput('Interior Emulsion / Silk Paint (20L)', 'interiorPaintDrum20L', 'Per 20L drum')}
              {renderRateInput('Exterior Weather-Shield Paint (20L)', 'exteriorPaintDrum20L', 'Per 20L drum')}
              {renderRateInput('Ceiling Acrylic White Paint (20L)', 'ceilingPaintDrum20L', 'Per 20L drum')}
              {renderRateInput('Top-Up Paint Gallon (4L)', 'paintGallon4L', 'Per 4L gallon')}
              {renderRateInput('Gloss Oil Paint for Wood/Metal (4L)', 'glossOilPaint4L', 'Per 4L tin')}
              {renderRateInput('External Steel Security Door', 'securityDoorUnit', 'Per installed door')}
              {renderRateInput('Internal Flush / Panel Door', 'flushDoorUnit', 'Complete with frame & shutter')}
              {renderRateInput('Glazed Window Unit', 'windowUnit', 'Average aluminium/casement unit')}
              {renderRateInput('Door Lock, Hinges & Ironmongery Set', 'lockIronmongerySet', 'Per door set')}
              {renderRateInput('Burglary Proof Grille', 'burglaryProofUnit', 'Per window/door security grille')}
              {renderRateInput('Stair Handrail / Balcony Balustrade', 'handrailBalustradePerM', 'Per linear meter')}
            </div>
          )}

          {tab === 'mep_labor' && (
            <div>
              <div className="pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Itemized Electrical &amp; Plumbing Rates</div>
              {renderRateInput('PVC Conduit Pipes & Boxes', 'conduitPackRate', 'Per bundle / pack')}
              {renderRateInput('1.5mm² Lighting Cable', 'cable1_5mmCoil', 'Per 100m coil')}
              {renderRateInput('2.5mm² Socket Cable', 'cable2_5mmCoil', 'Per 100m coil')}
              {renderRateInput('4.0mm² AC / Cooker Cable', 'cable4mmCoil', 'Per 100m coil')}
              {renderRateInput('16mm² Armoured Main Cable', 'cable16mmPerM', 'Per linear meter')}
              {renderRateInput('Distribution Board (DB) & Breakers', 'dbBoardRate', 'Per board incl. earthing')}
              {renderRateInput('Lighting Point / Fitting', 'lightPointRate', 'Per point (switch & fitting)')}
              {renderRateInput('Socket / AC Outlet Point', 'socketPointRate', 'Per outlet point')}
              {renderRateInput('Water Supply Pipe Run (PPR)', 'pipeRunPerM', 'Per linear meter incl. fittings')}
              {renderRateInput('Drainage PVC Pipe (110/75mm)', 'drainagePipe3mRate', 'Per 3.0m length')}
              {renderRateInput('Water Closet (WC) & Cistern', 'wcUnitRate', 'Per WC unit')}
              {renderRateInput('Washbasin / Kitchen Sink', 'washbasinRate', 'Per basin/sink unit')}
              {renderRateInput('Shower Mixer & Accessories', 'showerSetRate', 'Per complete set')}
              {renderRateInput('Electric Water Heater', 'waterHeaterRate', 'Per heater unit')}
              {renderRateInput('Septic Tank & Soakaway System', 'septicSoakawayRate', 'Complete chamber & soakaway')}

              <div className="pt-4 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Artisan Labor % per Construction Stage
              </div>
              {renderRateInput('Foundation & Substructure Labor %', 'laborPctFoundation', '% of stage materials')}
              {renderRateInput('RC Frame & Slab Labor %', 'laborPctFrame', '% of stage materials')}
              {renderRateInput('Walls & Lintels Labor %', 'laborPctWalls', '% of stage materials')}
              {renderRateInput('Roofing Labor %', 'laborPctRoof', '% of stage materials')}
              {renderRateInput('Finishes, Openings & MEP Labor %', 'laborPctFinishes', '% of stage materials')}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onUpdatePriceBook(DEFAULT_PRICE_BOOK)}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-lg bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            Save &amp; Apply
          </button>
        </div>
      </div>
    </div>
  );
};
