import type { UnitSystem } from '../types/estimation';

export const M_TO_FT = 3.28084;
export const M2_TO_FT2 = 10.76391;
export const M3_TO_FT3 = 35.31467;

export function mToDisplay(meters: number, unit: UnitSystem, decimals = 2): number {
  const val = unit === 'm' ? meters : meters * M_TO_FT;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function displayToM(displayValue: number, unit: UnitSystem): number {
  if (!Number.isFinite(displayValue)) return 0;
  return unit === 'm' ? displayValue : displayValue / M_TO_FT;
}

export function m2ToDisplay(m2: number, unit: UnitSystem, decimals = 2): number {
  const val = unit === 'm' ? m2 : m2 * M2_TO_FT2;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function displayToM2(displayValue: number, unit: UnitSystem): number {
  if (!Number.isFinite(displayValue)) return 0;
  return unit === 'm' ? displayValue : displayValue / M2_TO_FT2;
}

export function m3ToDisplay(m3: number, unit: UnitSystem, decimals = 2): number {
  const val = unit === 'm' ? m3 : m3 * M3_TO_FT3;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function lengthUnitLabel(unit: UnitSystem): string {
  return unit === 'm' ? 'm' : 'ft';
}

export function areaUnitLabel(unit: UnitSystem): string {
  return unit === 'm' ? 'm²' : 'ft²';
}

export function volumeUnitLabel(unit: UnitSystem): string {
  return unit === 'm' ? 'm³' : 'ft³';
}

export function formatCurrency(amount: number, symbol: string, compact = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact && Math.abs(safe) >= 1_000_000) {
    return `${symbol}${(safe / 1_000_000).toFixed(2)}M`;
  }
  if (compact && Math.abs(safe) >= 100_000) {
    return `${symbol}${(safe / 1_000).toFixed(1)}k`;
  }
  return `${symbol}${Math.round(safe).toLocaleString('en-US')}`;
}

export function formatQuantity(qty: number, unit: string): string {
  const safe = Number.isFinite(qty) ? qty : 0;
  const isDiscrete = ['bags', 'bag', 'pcs', 'lengths', 'sheets', 'cartons', 'drums', 'units', 'pts', 'fixtures', 'set'].some((u) =>
    unit.toLowerCase().includes(u)
  );
  if (isDiscrete) {
    return `${Math.ceil(safe).toLocaleString('en-US')} ${unit}`;
  }
  return `${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
}
