import React from 'react';
import {
  BookOpen,
  Calculator,
  FolderKanban,
  Menu,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { UnitSystem } from '../types/estimation';
import { formatCurrency } from '../utils/units';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  unitSystem: UnitSystem;
  onToggleUnit: (unit: UnitSystem) => void;
  onOpenMenu: () => void;
  onOpenProjects: () => void;
  projectCount: number;
  onOpenPriceBook: () => void;
  onOpenStandards: () => void;
  onOpenReset: () => void;
  onJumpToBOQ: () => void;
  grandTotal: number;
  currencySymbol: string;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  unitSystem,
  onToggleUnit,
  onOpenMenu,
  onOpenProjects,
  projectCount,
  onOpenPriceBook,
  onOpenStandards,
  onOpenReset,
  onJumpToBOQ,
  grandTotal,
  currencySymbol,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 h-14 sm:h-16 bg-slate-900 dark:bg-slate-950 text-white border-b border-slate-800">
      <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Drawer Trigger + Brand Wordmark */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 transition-colors cursor-pointer shrink-0 gap-1.5"
            aria-label="Open estimator pages menu"
            title="All Estimator Pages"
          >
            <Menu className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline text-xs font-semibold">Pages</span>
          </button>

          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-amber-600 flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4 text-white" />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
              BuildQuant Pro
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Unit Toggle */}
          <div
            className="inline-flex items-center rounded-xl bg-slate-800 p-0.5 border border-slate-700"
            role="group"
            aria-label="Measurement unit"
          >
            <button
              type="button"
              onClick={() => onToggleUnit('m')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                unitSystem === 'm'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Metric (Meters)"
            >
              m
            </button>
            <button
              type="button"
              onClick={() => onToggleUnit('ft')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                unitSystem === 'ft'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Imperial (Feet)"
            >
              ft
            </button>
          </div>

          {/* Desktop Quick Tools (Mobile gets these cleanly inside the Pages Drawer) */}
          <button
            type="button"
            onClick={onOpenProjects}
            className="hidden lg:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Offline Saved Projects & JSON Backup"
          >
            <FolderKanban className="w-3.5 h-3.5 text-amber-400" />
            <span>Projects ({projectCount})</span>
          </button>

          <button
            type="button"
            onClick={onOpenStandards}
            className="hidden xl:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Engineering Standards & Formulas"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span>Standards</span>
          </button>

          <button
            type="button"
            onClick={onOpenPriceBook}
            className="hidden lg:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Open Market Price Book Page"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Price Book</span>
          </button>

          {/* Running Grand Total -> Jump to Master BOQ */}
          <button
            type="button"
            onClick={onJumpToBOQ}
            className="inline-flex flex-col items-end justify-center min-h-[40px] px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-amber-500/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Open Master BOQ & Export"
          >
            <span className="hidden md:block text-[10px] leading-none text-slate-400 font-medium">
              Master BOQ
            </span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-400 leading-tight">
              <span className="sm:hidden">{formatCurrency(grandTotal, currencySymbol, true)}</span>
              <span className="hidden sm:inline">{formatCurrency(grandTotal, currencySymbol, false)}</span>
            </span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 hover:text-amber-300 transition-colors cursor-pointer shrink-0"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Desktop Reset Button */}
          <button
            type="button"
            onClick={onOpenReset}
            className="hidden sm:inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            title="Reset / New Project"
            aria-label="Reset / New Project"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="flex">
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </header>
  );
};
