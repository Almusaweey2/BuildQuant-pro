import React, { useEffect, useState } from 'react';
import type { UnitSystem } from '../types/estimation';
import {
  areaUnitLabel,
  displayToM,
  displayToM2,
  lengthUnitLabel,
  m2ToDisplay,
  mToDisplay,
} from '../utils/units';

interface DimensionInputProps {
  id: string;
  label: string;
  value: number; // canonical meters (or m2, or raw number)
  onChange: (newValue: number) => void;
  dimensionType?: 'length' | 'area' | 'count';
  unitSystem: UnitSystem;
  customUnit?: string;
  min?: number;
  max?: number;
  step?: number;
  helperText?: string;
  decimals?: number;
}

export const DimensionInput: React.FC<DimensionInputProps> = ({
  id,
  label,
  value,
  onChange,
  dimensionType = 'length',
  unitSystem,
  customUnit,
  min = 0,
  max,
  step = 0.1,
  helperText,
  decimals = 2,
}) => {
  const toDisplay = (val: number): number => {
    if (dimensionType === 'length') return mToDisplay(val, unitSystem, decimals);
    if (dimensionType === 'area') return m2ToDisplay(val, unitSystem, decimals);
    return val;
  };

  const fromDisplay = (disp: number): number => {
    if (dimensionType === 'length') return displayToM(disp, unitSystem);
    if (dimensionType === 'area') return displayToM2(disp, unitSystem);
    return disp;
  };

  const [text, setText] = useState<string>(() => String(toDisplay(value)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(String(toDisplay(value)));
    }
  }, [value, unitSystem, focused]);

  const unitSuffix =
    customUnit ??
    (dimensionType === 'length'
      ? lengthUnitLabel(unitSystem)
      : dimensionType === 'area'
      ? areaUnitLabel(unitSystem)
      : '');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(
        min,
        max !== undefined ? Math.min(max, fromDisplay(parsed)) : fromDisplay(parsed)
      );
      onChange(clamped);
    } else if (raw === '') {
      onChange(min);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    setText(String(toDisplay(value)));
  };

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onChange={handleChange}
          className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-3.5 pr-12 py-2.5 text-base font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-amber-600 dark:focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-colors"
        />
        {unitSuffix && (
          <span className="pointer-events-none absolute right-3.5 text-xs sm:text-sm font-mono font-semibold text-slate-500 dark:text-slate-400 select-none">
            {unitSuffix}
          </span>
        )}
      </div>
      {helperText && (
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{helperText}</p>
      )}
    </div>
  );
};
