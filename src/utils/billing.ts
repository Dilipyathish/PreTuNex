import type {
  BillCalculationResult,
  BillFormValues,
  BillValidationErrors,
  CurrencyCode,
  CurrencyConfig,
  GeneratedBill,
  SlabBreakdownLine,
  TariffCategory,
  TariffConfig,
  TariffSlab,
} from '../types/billing';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR)' },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar (USD)' },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (EUR)' },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (GBP)' },
};

export const DEFAULT_TARIFFS: Record<TariffCategory, TariffConfig> = {
  domestic: {
    category: 'domestic',
    name: 'Domestic Residential',
    fixedCharge: 75,
    taxRatePercent: 9,
    dueDays: 15,
    slabs: [
      { id: 'dom-1', minUnits: 0, maxUnits: 100, ratePerUnit: 3.5, label: 'Lifeline Tier' },
      { id: 'dom-2', minUnits: 100, maxUnits: 200, ratePerUnit: 4.8, label: 'Standard Tier' },
      { id: 'dom-3', minUnits: 200, maxUnits: 500, ratePerUnit: 6.5, label: 'High Usage Tier' },
      { id: 'dom-4', minUnits: 500, maxUnits: null, ratePerUnit: 8.2, label: 'Peak Tier' },
    ],
  },
  commercial: {
    category: 'commercial',
    name: 'Commercial Supply',
    fixedCharge: 180,
    taxRatePercent: 12,
    dueDays: 14,
    slabs: [
      { id: 'com-1', minUnits: 0, maxUnits: 100, ratePerUnit: 6.2, label: 'Base Commercial' },
      { id: 'com-2', minUnits: 100, maxUnits: 300, ratePerUnit: 7.8, label: 'Active Business' },
      { id: 'com-3', minUnits: 300, maxUnits: 600, ratePerUnit: 9.4, label: 'Extended Load' },
      { id: 'com-4', minUnits: 600, maxUnits: null, ratePerUnit: 11.2, label: 'Peak Commercial' },
    ],
  },
  industrial: {
    category: 'industrial',
    name: 'Industrial LT/HT',
    fixedCharge: 450,
    taxRatePercent: 15,
    dueDays: 10,
    slabs: [
      { id: 'ind-1', minUnits: 0, maxUnits: 500, ratePerUnit: 7.5, label: 'Base Load' },
      { id: 'ind-2', minUnits: 500, maxUnits: 1500, ratePerUnit: 9.1, label: 'Production Tier' },
      { id: 'ind-3', minUnits: 1500, maxUnits: 3000, ratePerUnit: 10.6, label: 'Heavy Load' },
      { id: 'ind-4', minUnits: 3000, maxUnits: null, ratePerUnit: 12.4, label: 'Bulk Industrial' },
    ],
  },
};

export function cloneDefaultTariffs(): Record<TariffCategory, TariffConfig> {
  return {
    domestic: {
      ...DEFAULT_TARIFFS.domestic,
      slabs: DEFAULT_TARIFFS.domestic.slabs.map((s) => ({ ...s })),
    },
    commercial: {
      ...DEFAULT_TARIFFS.commercial,
      slabs: DEFAULT_TARIFFS.commercial.slabs.map((s) => ({ ...s })),
    },
    industrial: {
      ...DEFAULT_TARIFFS.industrial,
      slabs: DEFAULT_TARIFFS.industrial.slabs.map((s) => ({ ...s })),
    },
  };
}

export function getSampleFormValues(): BillFormValues {
  return {
    consumerName: 'Aarav Kulkarni',
    consumerId: 'VL-2026-4819',
    meterNumber: 'MTR-88412-B',
    billingMonth: '2026-12',
    category: 'domestic',
    previousReading: '4280',
    currentReading: '4625',
  };
}

export function getEmptyFormValues(category: TariffCategory = 'domestic'): BillFormValues {
  return {
    consumerName: '',
    consumerId: '',
    meterNumber: '',
    billingMonth: '',
    category,
    previousReading: '',
    currentReading: '',
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const symbol = CURRENCIES[currency].symbol;
  const formatted = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatBillingMonth(monthValue: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthValue)) {
    return monthValue || '—';
  }
  const [yearStr, monthStr] = monthValue.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const date = new Date(Date.UTC(year, monthIndex, 1));
  if (Number.isNaN(date.getTime())) {
    return monthValue;
  }
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDisplayDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatSlabRange(slab: TariffSlab): string {
  if (slab.maxUnits === null) {
    return `Above ${slab.minUnits} kWh`;
  }
  const start = slab.minUnits === 0 ? 0 : slab.minUnits + 1;
  return `${start}–${slab.maxUnits} kWh`;
}

export function computeUnitsPreview(previousReading: string, currentReading: string): {
  units: number | null;
  status: 'empty' | 'invalid' | 'negative' | 'valid';
} {
  if (previousReading.trim() === '' || currentReading.trim() === '') {
    return { units: null, status: 'empty' };
  }
  const prev = Number(previousReading);
  const curr = Number(currentReading);
  if (!Number.isFinite(prev) || !Number.isFinite(curr) || prev < 0 || curr < 0) {
    return { units: null, status: 'invalid' };
  }
  if (curr < prev) {
    return { units: roundCurrency(curr - prev), status: 'negative' };
  }
  return { units: roundCurrency(curr - prev), status: 'valid' };
}

export function validateBillForm(values: BillFormValues): BillValidationErrors {
  const errors: BillValidationErrors = {};

  if (!values.consumerName.trim()) {
    errors.consumerName = 'Consumer name is required.';
  } else if (values.consumerName.trim().length < 2) {
    errors.consumerName = 'Enter at least 2 characters.';
  }

  if (!values.consumerId.trim()) {
    errors.consumerId = 'Consumer ID is required.';
  }

  if (!values.meterNumber.trim()) {
    errors.meterNumber = 'Meter number is required.';
  }

  if (!values.billingMonth.trim()) {
    errors.billingMonth = 'Select a billing month.';
  }

  const prevTrim = values.previousReading.trim();
  const currTrim = values.currentReading.trim();

  const prevNum = Number(prevTrim);
  const currNum = Number(currTrim);

  if (prevTrim === '') {
    errors.previousReading = 'Previous reading is required.';
  } else if (!Number.isFinite(prevNum) || prevNum < 0) {
    errors.previousReading = 'Enter a non-negative number.';
  }

  if (currTrim === '') {
    errors.currentReading = 'Current reading is required.';
  } else if (!Number.isFinite(currNum) || currNum < 0) {
    errors.currentReading = 'Enter a non-negative number.';
  } else if (!errors.previousReading && currNum < prevNum) {
    errors.currentReading = 'Current reading cannot be less than previous reading.';
  }

  return errors;
}

export function calculateBill(
  previousReading: number,
  currentReading: number,
  tariff: TariffConfig
): BillCalculationResult {
  if (!Number.isFinite(previousReading) || !Number.isFinite(currentReading)) {
    throw new Error('Meter readings must be finite numbers.');
  }
  if (previousReading < 0 || currentReading < 0) {
    throw new Error('Meter readings cannot be negative.');
  }
  if (currentReading < previousReading) {
    throw new Error('Current reading cannot be less than previous reading.');
  }

  const unitsConsumed = roundCurrency(currentReading - previousReading);
  const orderedSlabs = [...tariff.slabs].sort((a, b) => a.minUnits - b.minUnits);

  let remainingUnits = unitsConsumed;
  const slabBreakdown: SlabBreakdownLine[] = [];

  for (const slab of orderedSlabs) {
    if (remainingUnits <= 0 && unitsConsumed > 0) {
      slabBreakdown.push({
        slabId: slab.id,
        label: slab.label,
        rangeText: formatSlabRange(slab),
        units: 0,
        ratePerUnit: slab.ratePerUnit,
        amount: 0,
      });
      continue;
    }

    const capacity = slab.maxUnits === null ? Infinity : Math.max(0, slab.maxUnits - slab.minUnits);
    const unitsInSlab = unitsConsumed === 0 ? 0 : roundCurrency(Math.min(remainingUnits, capacity));
    const amount = roundCurrency(unitsInSlab * slab.ratePerUnit);

    slabBreakdown.push({
      slabId: slab.id,
      label: slab.label,
      rangeText: formatSlabRange(slab),
      units: unitsInSlab,
      ratePerUnit: slab.ratePerUnit,
      amount,
    });

    remainingUnits = roundCurrency(Math.max(0, remainingUnits - unitsInSlab));
  }

  const energyCharge = roundCurrency(
    slabBreakdown.reduce((sum, line) => sum + line.amount, 0)
  );
  const fixedCharge = roundCurrency(Math.max(0, tariff.fixedCharge));
  const subtotal = roundCurrency(energyCharge + fixedCharge);
  const taxRatePercent = Math.max(0, tariff.taxRatePercent);
  const taxAmount = roundCurrency((subtotal * taxRatePercent) / 100);
  const rawTotal = roundCurrency(subtotal + taxAmount);
  const totalAmount = Math.round(rawTotal);
  const roundOff = roundCurrency(totalAmount - rawTotal);
  const effectiveRate = unitsConsumed > 0 ? roundCurrency(totalAmount / unitsConsumed) : 0;

  return {
    unitsConsumed,
    slabBreakdown,
    energyCharge,
    fixedCharge,
    subtotal,
    taxRatePercent,
    taxAmount,
    rawTotal,
    roundOff,
    totalAmount,
    effectiveRate,
  };
}

export function generateInvoiceNumber(consumerId: string, billingMonth: string, issuedDate = new Date()): string {
  const monthPart = /^\d{4}-\d{2}$/.test(billingMonth)
    ? billingMonth.replace('-', '')
    : `${issuedDate.getFullYear()}${String(issuedDate.getMonth() + 1).padStart(2, '0')}`;
  const cleanId = consumerId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-4) || '0000';
  const timeStamp = `${String(issuedDate.getDate()).padStart(2, '0')}${String(issuedDate.getHours()).padStart(2, '0')}${String(issuedDate.getMinutes()).padStart(2, '0')}${String(issuedDate.getSeconds()).padStart(2, '0')}`;
  return `INV-${monthPart}-${cleanId}-${timeStamp}`;
}

export function createGeneratedBill(
  values: BillFormValues,
  tariff: TariffConfig,
  currency: CurrencyCode,
  issuedDate = new Date()
): GeneratedBill {
  const previousReading = Number(values.previousReading);
  const currentReading = Number(values.currentReading);
  const calculation = calculateBill(previousReading, currentReading, tariff);
  const due = new Date(issuedDate.getTime() + tariff.dueDays * 24 * 60 * 60 * 1000);

  return {
    invoiceNumber: generateInvoiceNumber(values.consumerId, values.billingMonth, issuedDate),
    issuedAt: issuedDate.toISOString(),
    dueDate: due.toISOString(),
    consumerName: values.consumerName.trim(),
    consumerId: values.consumerId.trim().toUpperCase(),
    meterNumber: values.meterNumber.trim().toUpperCase(),
    billingMonth: values.billingMonth,
    category: tariff.category,
    categoryName: tariff.name,
    currency,
    previousReading,
    currentReading,
    calculation,
  };
}

export function sanitizeTariffSlabRate(value: string, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }
  return roundCurrency(parsed);
}
