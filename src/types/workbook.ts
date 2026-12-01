export type SheetId =
  | 'Ozet_Panel'
  | 'Malzeme_Listesi'
  | 'Satin_Alma_Hareketleri'
  | 'Aylik_Butce_Karsilastirma'
  | 'Calc_Mimarisi';

export type FormulaLang = 'EN' | 'TR';

export type MaterialCategory =
  | 'Otomasyon & Elektronik'
  | 'Mekanik & Profil'
  | 'Sarf & Prototipleme'
  | 'Baskı & Görsel Tasarım'
  | 'Etkinlik & Lojistik';

export type OperationType = 'Satın Alma' | 'Sarf Çıkışı';

export type StockStatus = 'Kritik Stok' | 'Sınırda' | 'Yeterli';

export type BudgetStatus = 'Bütçe Aşımı' | 'Dikkat (%80+)' | 'Bütçe İçi' | 'Limit Tanımsız';

export interface MaterialItem {
  id: string;
  code: string;
  name: string;
  category: MaterialCategory;
  unit: string;
  unitPriceExclVat: number;
  vatRate: number; // e.g., 0.20 or 0.10
  initialStock: number;
  criticalThreshold: number;
}

export interface EvaluatedMaterial extends MaterialItem {
  rowNumber: number;
  unitPriceInclVat: number;
  purchasedQty: number;
  consumedQty: number;
  currentStock: number;
  stockStatus: StockStatus;
  totalSpendInclVat: number;
  stockValueExclVat: number;
}

export interface TransactionItem {
  id: string;
  txId: string;
  date: string; // YYYY-MM-DD
  operationType: OperationType;
  materialCode: string;
  quantity: number;
  discountRate: number; // 0 to 0.50
  supplierOrNote: string;
}

export interface EvaluatedTransaction extends TransactionItem {
  rowNumber: number;
  period: string; // YYYY-MM
  periodLabel: string; // e.g., Ekim 2026
  materialName: string;
  category: MaterialCategory | 'Tanımsız';
  unit: string;
  unitPriceExclVat: number;
  vatRate: number;
  subtotalAfterDiscount: number;
  discountAmount: number;
  vatAmount: number;
  totalInclVat: number;
  errorStatus: string;
  hasError: boolean;
  hasWarning: boolean;
}

export interface MonthlyBudgetItem {
  id: string;
  period: string; // YYYY-MM
  category: MaterialCategory;
  plannedLimit: number;
}

export interface EvaluatedBudgetRow extends MonthlyBudgetItem {
  rowNumber: number;
  periodLabel: string;
  actualSpend: number;
  remainingBudget: number;
  varianceAmount: number; // actual - planned
  varianceRate: number; // (actual - planned) / planned
  usageRate: number; // actual / planned
  transactionCount: number;
  status: BudgetStatus;
}

export interface WhatIfScenario {
  priceShiftPct: number; // -20 to +40
  discountBoostPct: number; // 0 to +15
  vatOverride: 'Mevcut' | '10' | '20';
}

export interface MonthlySummary {
  period: string;
  periodLabel: string;
  planned: number;
  actual: number;
  netBeforeVat: number;
  vatTotal: number;
  discountSaved: number;
  remaining: number;
  usageRate: number;
  txCount: number;
}

export interface CategorySummary {
  category: MaterialCategory;
  planned: number;
  actual: number;
  remaining: number;
  usageRate: number;
  materialCount: number;
  txCount: number;
  status: BudgetStatus;
}

export interface ActiveCellInfo {
  sheet: SheetId;
  cellRef: string; // e.g. "G2"
  columnLabel: string;
  valueDisplay: string;
  formulaEN: string;
  formulaTR: string;
  description: string;
}

export interface EvaluatedWorkbook {
  materials: EvaluatedMaterial[];
  transactions: EvaluatedTransaction[];
  budgets: EvaluatedBudgetRow[];
  monthlySummaries: MonthlySummary[];
  categorySummaries: CategorySummary[];
  totals: {
    plannedBudget: number;
    actualSpend: number;
    remainingBudget: number;
    varianceRate: number;
    usageRate: number;
    totalDiscountSaved: number;
    totalVatPaid: number;
    totalNetSpend: number;
    criticalStockCount: number;
    overBudgetRowCount: number;
    warningBudgetRowCount: number;
    errorTxCount: number;
    totalInventoryValue: number;
    totalTxCount: number;
  };
}
