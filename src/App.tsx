import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { BillForm } from './components/BillForm';
import { BillReceipt } from './components/BillReceipt';
import { HistoryView } from './components/HistoryView';
import { StatisticsView } from './components/StatisticsView';
import { TariffSlabsView } from './components/TariffSlabsView';
import type {
  BillFormValues,
  BillValidationErrors,
  CurrencyCode,
  GeneratedBill,
  TariffCategory,
  TariffConfig,
} from './types/billing';
import {
  cloneDefaultTariffs,
  createGeneratedBill,
  getEmptyFormValues,
  getSampleFormValues,
  validateBillForm,
} from './utils/billing';

type AppTab = 'calculator' | 'tariffs' | 'statistics' | 'history';

const STORAGE_KEYS = {
  tariffs: 'voltledger_tariffs_v1',
  currency: 'voltledger_currency_v1',
  history: 'voltledger_history_v1',
};

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy restrictions
  }
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'calculator', label: 'Calculator' },
  { id: 'tariffs', label: 'Tariff Slabs' },
  { id: 'statistics', label: 'Statistics' },
  { id: 'history', label: 'History' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const saved = readLocalJson<CurrencyCode>(STORAGE_KEYS.currency, 'INR');
    return saved === 'INR' || saved === 'USD' || saved === 'EUR' || saved === 'GBP'
      ? saved
      : 'INR';
  });
  const [tariffs, setTariffs] = useState<Record<TariffCategory, TariffConfig>>(() => {
    const saved = readLocalJson<Record<TariffCategory, TariffConfig> | null>(
      STORAGE_KEYS.tariffs,
      null
    );
    if (saved && saved.domestic && saved.commercial && saved.industrial) {
      return saved;
    }
    return cloneDefaultTariffs();
  });

  const [formValues, setFormValues] = useState<BillFormValues>(() => getSampleFormValues());
  const [errors, setErrors] = useState<BillValidationErrors>({});
  const [activeBill, setActiveBill] = useState<GeneratedBill | null>(() => {
    const sample = getSampleFormValues();
    return createGeneratedBill(sample, cloneDefaultTariffs()[sample.category], 'INR');
  });
  const [history, setHistory] = useState<GeneratedBill[]>(() =>
    readLocalJson<GeneratedBill[]>(STORAGE_KEYS.history, [])
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.tariffs, tariffs);
  }, [tariffs]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.currency, currency);
  }, [currency]);

  useEffect(() => {
    writeLocalJson(STORAGE_KEYS.history, history);
  }, [history]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const currentTariff = useMemo(
    () => tariffs[formValues.category],
    [tariffs, formValues.category]
  );

  const handleFieldChange = <K extends keyof BillFormValues>(
    field: K,
    value: BillFormValues[K]
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field as keyof BillValidationErrors];
      return next;
    });
  };

  const handleGenerateBill = () => {
    const validationErrors = validateBillForm(formValues);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const bill = createGeneratedBill(formValues, tariffs[formValues.category], currency);
    setActiveBill(bill);
    setHistory((prev) => [bill, ...prev.slice(0, 49)]);
    setToastMessage(`Bill generated for ${bill.consumerName}`);
  };

  const handleClearBill = () => {
    setFormValues(getEmptyFormValues(formValues.category));
    setErrors({});
    setActiveBill(null);
    setToastMessage('Form and receipt cleared');
  };

  const handleLoadSample = () => {
    const sample = getSampleFormValues();
    setFormValues(sample);
    setErrors({});
    const bill = createGeneratedBill(sample, tariffs[sample.category], currency);
    setActiveBill(bill);
  };

  const handlePrintBill = () => {
    if (!activeBill) {
      setActiveTab('calculator');
      setToastMessage('Generate a bill first to print the receipt');
      return;
    }
    if (activeTab !== 'calculator') {
      setActiveTab('calculator');
      window.setTimeout(() => window.print(), 80);
      return;
    }
    window.print();
  };

  const handleUpdateTariffMeta = (
    category: TariffCategory,
    field: 'fixedCharge' | 'taxRatePercent' | 'dueDays',
    value: number
  ) => {
    setTariffs((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [field]: value,
      },
    }));
  };

  const handleUpdateSlabRate = (category: TariffCategory, slabId: string, rate: number) => {
    setTariffs((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        slabs: prev[category].slabs.map((slab) =>
          slab.id === slabId ? { ...slab, ratePerUnit: rate } : slab
        ),
      },
    }));
  };

  const handleResetTariffs = () => {
    setTariffs(cloneDefaultTariffs());
    setToastMessage('Tariff slabs reset to defaults');
  };

  const handleViewHistoryBill = (bill: GeneratedBill) => {
    setActiveBill(bill);
    setFormValues({
      consumerName: bill.consumerName,
      consumerId: bill.consumerId,
      meterNumber: bill.meterNumber,
      billingMonth: bill.billingMonth,
      category: bill.category,
      previousReading: String(bill.previousReading),
      currentReading: String(bill.currentReading),
    });
    setErrors({});
    setActiveTab('calculator');
  };

  const handleDeleteHistoryBill = (invoiceNumber: string) => {
    setHistory((prev) => prev.filter((item) => item.invoiceNumber !== invoiceNumber));
  };

  const handleClearHistory = () => {
    setHistory([]);
    setToastMessage('Saved bill history cleared');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#0F172A]">
      <header className="no-print sticky top-0 z-20 border-b border-[#E2E6EC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#calculator"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('calculator');
            }}
            className="font-display shrink-0 whitespace-nowrap text-lg font-extrabold tracking-tight text-[#0F172A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded"
          >
            PreTuNex
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 rounded ${
                    active ? 'text-[#0F172A]' : 'text-[#526071] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-[21px] left-0 h-[2px] bg-[#1D4ED8]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handlePrintBill}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E293B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 focus-visible:ring-offset-2"
          >
            <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Print Bill
          </button>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-[#EEF1F5] px-3 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                    : 'text-[#526071] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {activeTab === 'calculator' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <BillForm
                values={formValues}
                errors={errors}
                tariff={currentTariff}
                currency={currency}
                onChange={handleFieldChange}
                onGenerate={handleGenerateBill}
                onClear={handleClearBill}
                onLoadSample={handleLoadSample}
                hasActiveBill={Boolean(activeBill)}
              />
            </div>

            <div className="lg:col-span-7">
              <BillReceipt
                bill={activeBill}
                onLoadSample={handleLoadSample}
              />
            </div>
          </div>
        )}

        {activeTab === 'tariffs' && (
          <TariffSlabsView
            tariffs={tariffs}
            selectedCategory={formValues.category}
            currency={currency}
            onSelectCategory={(cat) => handleFieldChange('category', cat)}
            onCurrencyChange={(nextCurrency) => setCurrency(nextCurrency)}
            onUpdateTariffMeta={handleUpdateTariffMeta}
            onUpdateSlabRate={handleUpdateSlabRate}
            onResetDefaults={handleResetTariffs}
          />
        )}

        {activeTab === 'statistics' && (
          <StatisticsView
            tariffs={tariffs}
            selectedCategory={formValues.category}
            currency={currency}
            activeBill={activeBill}
            history={history}
            onSelectCategory={(cat) => handleFieldChange('category', cat)}
            onGoToCalculator={() => setActiveTab('calculator')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            bills={history}
            onViewBill={handleViewHistoryBill}
            onDeleteBill={handleDeleteHistoryBill}
            onClearHistory={handleClearHistory}
            onGoToCalculator={() => setActiveTab('calculator')}
          />
        )}
      </main>

      <footer className="no-print mt-8 border-t border-[#E2E6EC] py-5">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#64748B] sm:px-6 lg:px-8">
          <span>PreTuNex Electric Current Bill Calculator</span>
          <span>Progressive slab billing · Usage statistics · Printable receipts</span>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-4 z-30 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-lg sm:right-6 sm:bottom-6"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
