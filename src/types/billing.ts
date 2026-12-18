export type TariffCategory = 'domestic' | 'commercial' | 'industrial';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export interface TariffSlab {
  id: string;
  minUnits: number;
  maxUnits: number | null;
  ratePerUnit: number;
  label: string;
}

export interface TariffConfig {
  category: TariffCategory;
  name: string;
  fixedCharge: number;
  taxRatePercent: number;
  dueDays: number;
  slabs: TariffSlab[];
}

export interface BillFormValues {
  consumerName: string;
  consumerId: string;
  meterNumber: string;
  billingMonth: string;
  category: TariffCategory;
  previousReading: string;
  currentReading: string;
}

export type BillFieldErrorKey =
  | 'consumerName'
  | 'consumerId'
  | 'meterNumber'
  | 'billingMonth'
  | 'previousReading'
  | 'currentReading';

export type BillValidationErrors = Partial<Record<BillFieldErrorKey, string>>;

export interface SlabBreakdownLine {
  slabId: string;
  label: string;
  rangeText: string;
  units: number;
  ratePerUnit: number;
  amount: number;
}

export interface BillCalculationResult {
  unitsConsumed: number;
  slabBreakdown: SlabBreakdownLine[];
  energyCharge: number;
  fixedCharge: number;
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  rawTotal: number;
  roundOff: number;
  totalAmount: number;
  effectiveRate: number;
}

export interface GeneratedBill {
  invoiceNumber: string;
  issuedAt: string;
  dueDate: string;
  consumerName: string;
  consumerId: string;
  meterNumber: string;
  billingMonth: string;
  category: TariffCategory;
  categoryName: string;
  currency: CurrencyCode;
  previousReading: number;
  currentReading: number;
  calculation: BillCalculationResult;
}
