import type {
  CurrencyCode,
  GeneratedBill,
  TariffCategory,
  TariffConfig,
} from '../types/billing';
import { calculateBill, roundCurrency } from './billing';

export interface UsageCurvePoint {
  units: number;
  energyCharge: number;
  fixedCharge: number;
  taxAmount: number;
  totalAmount: number;
  effectiveRate: number;
  marginalRate: number;
}

export interface CostComposition {
  energyAmount: number;
  fixedAmount: number;
  taxAmount: number;
  totalAmount: number;
  energyPercent: number;
  fixedPercent: number;
  taxPercent: number;
}

export interface CategoryComparisonRow {
  category: TariffCategory;
  name: string;
  units: number;
  energyCharge: number;
  fixedCharge: number;
  taxAmount: number;
  totalAmount: number;
  effectiveRate: number;
}

export interface UsageBandBucket {
  id: string;
  label: string;
  count: number;
  units: number;
  amount: number;
}

export interface HistoryStatistics {
  billCount: number;
  totalUnits: number;
  totalAmount: number;
  averageUnits: number;
  medianUnits: number;
  averageBill: number;
  minUnits: number;
  maxUnits: number;
  minBillAmount: number;
  maxBillAmount: number;
  weightedAvgRate: number;
  composition: CostComposition;
  bands: UsageBandBucket[];
  byCategory: {
    category: TariffCategory;
    name: string;
    count: number;
    totalUnits: number;
    totalAmount: number;
  }[];
}

export const STANDARD_USAGE_POINTS = [0, 50, 100, 150, 200, 300, 400, 500, 650, 800, 1000];

export function getMarginalRateForUnits(units: number, tariff: TariffConfig): number {
  const ordered = [...tariff.slabs].sort((a, b) => a.minUnits - b.minUnits);
  if (ordered.length === 0) return 0;
  for (const slab of ordered) {
    if (slab.maxUnits === null || units <= slab.maxUnits) {
      return slab.ratePerUnit;
    }
  }
  return ordered[ordered.length - 1].ratePerUnit;
}

export function buildUsageCurve(
  tariff: TariffConfig,
  points: number[] = STANDARD_USAGE_POINTS
): UsageCurvePoint[] {
  return points.map((units) => {
    const calc = calculateBill(0, units, tariff);
    return {
      units,
      energyCharge: calc.energyCharge,
      fixedCharge: calc.fixedCharge,
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      effectiveRate: calc.effectiveRate,
      marginalRate: getMarginalRateForUnits(units, tariff),
    };
  });
}

export function computeCostComposition(
  energyAmount: number,
  fixedAmount: number,
  taxAmount: number
): CostComposition {
  const totalAmount = roundCurrency(energyAmount + fixedAmount + taxAmount);
  if (totalAmount <= 0) {
    return {
      energyAmount: 0,
      fixedAmount: 0,
      taxAmount: 0,
      totalAmount: 0,
      energyPercent: 0,
      fixedPercent: 0,
      taxPercent: 0,
    };
  }
  const energyPercent = roundCurrency((energyAmount / totalAmount) * 100);
  const fixedPercent = roundCurrency((fixedAmount / totalAmount) * 100);
  const taxPercent = roundCurrency(Math.max(0, 100 - energyPercent - fixedPercent));
  return {
    energyAmount: roundCurrency(energyAmount),
    fixedAmount: roundCurrency(fixedAmount),
    taxAmount: roundCurrency(taxAmount),
    totalAmount,
    energyPercent,
    fixedPercent,
    taxPercent,
  };
}

export function compareTariffCategories(
  units: number,
  tariffs: Record<TariffCategory, TariffConfig>
): CategoryComparisonRow[] {
  const safeUnits = Math.max(0, Number.isFinite(units) ? units : 0);
  const order: TariffCategory[] = ['domestic', 'commercial', 'industrial'];
  return order.map((category) => {
    const tariff = tariffs[category];
    const calc = calculateBill(0, safeUnits, tariff);
    return {
      category,
      name: tariff.name,
      units: calc.unitsConsumed,
      energyCharge: calc.energyCharge,
      fixedCharge: calc.fixedCharge,
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      effectiveRate: calc.effectiveRate,
    };
  });
}

export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return roundCurrency(sorted[mid]);
  }
  return roundCurrency((sorted[mid - 1] + sorted[mid]) / 2);
}

export function computeHistoryStatistics(bills: GeneratedBill[]): HistoryStatistics {
  const bands: UsageBandBucket[] = [
    { id: 'band-0-100', label: '0–100 kWh', count: 0, units: 0, amount: 0 },
    { id: 'band-101-200', label: '101–200 kWh', count: 0, units: 0, amount: 0 },
    { id: 'band-201-500', label: '201–500 kWh', count: 0, units: 0, amount: 0 },
    { id: 'band-500-plus', label: 'Above 500 kWh', count: 0, units: 0, amount: 0 },
  ];

  const categoryTotals: Record<
    TariffCategory,
    { name: string; count: number; totalUnits: number; totalAmount: number }
  > = {
    domestic: { name: 'Domestic Residential', count: 0, totalUnits: 0, totalAmount: 0 },
    commercial: { name: 'Commercial Supply', count: 0, totalUnits: 0, totalAmount: 0 },
    industrial: { name: 'Industrial LT/HT', count: 0, totalUnits: 0, totalAmount: 0 },
  };

  if (bills.length === 0) {
    return {
      billCount: 0,
      totalUnits: 0,
      totalAmount: 0,
      averageUnits: 0,
      medianUnits: 0,
      averageBill: 0,
      minUnits: 0,
      maxUnits: 0,
      minBillAmount: 0,
      maxBillAmount: 0,
      weightedAvgRate: 0,
      composition: computeCostComposition(0, 0, 0),
      bands,
      byCategory: (['domestic', 'commercial', 'industrial'] as TariffCategory[]).map((cat) => ({
        category: cat,
        ...categoryTotals[cat],
      })),
    };
  }

  let totalUnits = 0;
  let totalAmount = 0;
  let totalEnergy = 0;
  let totalFixed = 0;
  let totalTax = 0;
  const unitsList: number[] = [];
  let minUnits = Infinity;
  let maxUnits = -Infinity;
  let minBillAmount = Infinity;
  let maxBillAmount = -Infinity;

  for (const bill of bills) {
    const u = bill.calculation.unitsConsumed;
    const amt = bill.calculation.totalAmount;
    totalUnits += u;
    totalAmount += amt;
    totalEnergy += bill.calculation.energyCharge;
    totalFixed += bill.calculation.fixedCharge;
    totalTax += bill.calculation.taxAmount;
    unitsList.push(u);

    if (u < minUnits) minUnits = u;
    if (u > maxUnits) maxUnits = u;
    if (amt < minBillAmount) minBillAmount = amt;
    if (amt > maxBillAmount) maxBillAmount = amt;

    const bandIndex = u <= 100 ? 0 : u <= 200 ? 1 : u <= 500 ? 2 : 3;
    bands[bandIndex].count += 1;
    bands[bandIndex].units = roundCurrency(bands[bandIndex].units + u);
    bands[bandIndex].amount = roundCurrency(bands[bandIndex].amount + amt);

    const catBucket = categoryTotals[bill.category];
    catBucket.name = bill.categoryName;
    catBucket.count += 1;
    catBucket.totalUnits = roundCurrency(catBucket.totalUnits + u);
    catBucket.totalAmount = roundCurrency(catBucket.totalAmount + amt);
  }

  totalUnits = roundCurrency(totalUnits);
  totalAmount = roundCurrency(totalAmount);

  return {
    billCount: bills.length,
    totalUnits,
    totalAmount,
    averageUnits: roundCurrency(totalUnits / bills.length),
    medianUnits: computeMedian(unitsList),
    averageBill: roundCurrency(totalAmount / bills.length),
    minUnits: roundCurrency(minUnits),
    maxUnits: roundCurrency(maxUnits),
    minBillAmount: roundCurrency(minBillAmount),
    maxBillAmount: roundCurrency(maxBillAmount),
    weightedAvgRate: totalUnits > 0 ? roundCurrency(totalAmount / totalUnits) : 0,
    composition: computeCostComposition(totalEnergy, totalFixed, totalTax),
    bands,
    byCategory: (['domestic', 'commercial', 'industrial'] as TariffCategory[]).map((cat) => ({
      category: cat,
      ...categoryTotals[cat],
    })),
  };
}

export function buildUsageCurveCsv(
  curve: UsageCurvePoint[],
  tariffName: string,
  currency: CurrencyCode
): string {
  const header = [
    'Tariff',
    'Currency',
    'Units_kWh',
    'Energy_Charge',
    'Fixed_Charge',
    'Tax_Amount',
    'Total_Payable',
    'Effective_Rate_Per_kWh',
    'Marginal_Rate_Per_kWh',
  ].join(',');

  const safeTariff = `"${tariffName.replace(/"/g, '""')}"`;
  const rows = curve.map((pt) =>
    [
      safeTariff,
      currency,
      pt.units,
      pt.energyCharge.toFixed(2),
      pt.fixedCharge.toFixed(2),
      pt.taxAmount.toFixed(2),
      pt.totalAmount.toFixed(2),
      pt.effectiveRate.toFixed(2),
      pt.marginalRate.toFixed(2),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
