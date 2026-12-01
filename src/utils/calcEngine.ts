import { CATEGORIES, PERIODS } from '../data/initialData';
import {
  ActiveCellInfo,
  BudgetStatus,
  CategorySummary,
  EvaluatedBudgetRow,
  EvaluatedMaterial,
  EvaluatedTransaction,
  EvaluatedWorkbook,
  MaterialItem,
  MonthlyBudgetItem,
  MonthlySummary,
  SheetId,
  StockStatus,
  TransactionItem,
  WhatIfScenario,
} from '../types/workbook';

export function formatTRY(value: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPct(ratio: number, decimals = 1): string {
  return `%${(ratio * 100).toFixed(decimals).replace('.', ',')}`;
}

export function formatNum(value: number, decimals = 0): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function getPeriodLabel(period: string): string {
  const found = PERIODS.find((p) => p.key === period);
  if (found) return found.label;
  const [year, month] = period.split('-');
  const monthNames: Record<string, string> = {
    '01': 'Ocak',
    '02': 'Şubat',
    '03': 'Mart',
    '04': 'Nisan',
    '05': 'Mayıs',
    '06': 'Haziran',
    '07': 'Temmuz',
    '08': 'Ağustos',
    '09': 'Eylül',
    '10': 'Ekim',
    '11': 'Kasım',
    '12': 'Aralık',
  };
  return month && monthNames[month] ? `${monthNames[month]} ${year}` : period;
}

export function evaluateWorkbook(
  rawMaterials: MaterialItem[],
  rawTransactions: TransactionItem[],
  rawBudgets: MonthlyBudgetItem[],
  scenario?: WhatIfScenario
): EvaluatedWorkbook {
  const materialMap = new Map<string, MaterialItem>();
  for (const m of rawMaterials) {
    materialMap.set(m.code.trim().toUpperCase(), m);
  }

  const priceFactor = scenario ? 1 + scenario.priceShiftPct / 100 : 1;
  const extraDiscount = scenario ? scenario.discountBoostPct / 100 : 0;

  // Step 1: Evaluate Transactions (simulating VLOOKUP + IF/ISNA error control)
  const evaluatedTransactions: EvaluatedTransaction[] = rawTransactions.map((tx, idx) => {
    const rowNumber = idx + 2;
    const codeKey = tx.materialCode.trim().toUpperCase();
    const matched = materialMap.get(codeKey);
    const period = tx.date ? tx.date.slice(0, 7) : 'Tanımsız';
    const periodLabel = getPeriodLabel(period);

    const isUnknownCode = !matched;
    const isInvalidQty = !Number.isFinite(tx.quantity) || tx.quantity <= 0;
    const isWarningDiscount = tx.discountRate < 0 || tx.discountRate > 0.5;

    let errorStatus = 'Geçerli';
    let hasError = false;
    let hasWarning = false;

    if (isUnknownCode) {
      errorStatus = 'HATA: Geçersiz Malzeme Kodu (#YOK)';
      hasError = true;
    } else if (isInvalidQty) {
      errorStatus = 'HATA: Miktar <= 0 Olamaz';
      hasError = true;
    } else if (isWarningDiscount) {
      errorStatus = 'UYARI: İskonto %0–%50 Dışı';
      hasWarning = true;
    }

    const baseUnitPrice = matched ? matched.unitPriceExclVat * priceFactor : 0;
    const vatRate = matched
      ? scenario && scenario.vatOverride !== 'Mevcut'
        ? Number(scenario.vatOverride) / 100
        : matched.vatRate
      : 0;

    const effectiveDiscount = Math.min(0.65, Math.max(0, tx.discountRate + (tx.operationType === 'Satın Alma' ? extraDiscount : 0)));
    const isPurchase = tx.operationType === 'Satın Alma';

    const grossBeforeDiscount = isPurchase && !hasError ? tx.quantity * baseUnitPrice : 0;
    const discountAmount = grossBeforeDiscount * effectiveDiscount;
    const subtotalAfterDiscount = grossBeforeDiscount - discountAmount;
    const vatAmount = subtotalAfterDiscount * vatRate;
    const totalInclVat = subtotalAfterDiscount + vatAmount;

    return {
      ...tx,
      rowNumber,
      period,
      periodLabel,
      materialName: matched ? matched.name : 'HATA: Kod Bulunamadı',
      category: matched ? matched.category : 'Tanımsız',
      unit: matched ? matched.unit : '-',
      unitPriceExclVat: baseUnitPrice,
      vatRate,
      subtotalAfterDiscount,
      discountAmount,
      vatAmount,
      totalInclVat,
      errorStatus,
      hasError,
      hasWarning,
    };
  });

  // Step 2: Evaluate Materials (simulating SUMIF / SUMPRODUCT from Transactions)
  const evaluatedMaterials: EvaluatedMaterial[] = rawMaterials.map((m, idx) => {
    const rowNumber = idx + 2;
    const codeKey = m.code.trim().toUpperCase();

    let purchasedQty = 0;
    let consumedQty = 0;
    let totalSpendInclVat = 0;

    for (const tx of evaluatedTransactions) {
      if (tx.materialCode.trim().toUpperCase() === codeKey && !tx.hasError) {
        if (tx.operationType === 'Satın Alma') {
          purchasedQty += tx.quantity;
          totalSpendInclVat += tx.totalInclVat;
        } else {
          consumedQty += tx.quantity;
        }
      }
    }

    const currentStock = m.initialStock + purchasedQty - consumedQty;
    let stockStatus: StockStatus = 'Yeterli';
    if (currentStock <= m.criticalThreshold) {
      stockStatus = 'Kritik Stok';
    } else if (currentStock <= Math.ceil(m.criticalThreshold * 1.35)) {
      stockStatus = 'Sınırda';
    }

    const effectiveVat =
      scenario && scenario.vatOverride !== 'Mevcut' ? Number(scenario.vatOverride) / 100 : m.vatRate;
    const adjUnitPrice = m.unitPriceExclVat * priceFactor;

    return {
      ...m,
      unitPriceExclVat: adjUnitPrice,
      vatRate: effectiveVat,
      rowNumber,
      unitPriceInclVat: adjUnitPrice * (1 + effectiveVat),
      purchasedQty,
      consumedQty,
      currentStock,
      stockStatus,
      totalSpendInclVat,
      stockValueExclVat: Math.max(0, currentStock) * adjUnitPrice,
    };
  });

  // Step 3: Evaluate Monthly Budgets (simulating SUMPRODUCT + COUNTIF + IF Conditional Formatting)
  const evaluatedBudgets: EvaluatedBudgetRow[] = rawBudgets.map((b, idx) => {
    const rowNumber = idx + 2;
    let actualSpend = 0;
    let transactionCount = 0;

    for (const tx of evaluatedTransactions) {
      if (tx.period === b.period && tx.category === b.category && !tx.hasError) {
        transactionCount += 1;
        if (tx.operationType === 'Satın Alma') {
          actualSpend += tx.totalInclVat;
        }
      }
    }

    const remainingBudget = b.plannedLimit - actualSpend;
    const varianceAmount = actualSpend - b.plannedLimit;
    const varianceRate = b.plannedLimit > 0 ? varianceAmount / b.plannedLimit : 0;
    const usageRate = b.plannedLimit > 0 ? actualSpend / b.plannedLimit : 0;

    let status: BudgetStatus = 'Bütçe İçi';
    if (b.plannedLimit <= 0) {
      status = 'Limit Tanımsız';
    } else if (usageRate > 1) {
      status = 'Bütçe Aşımı';
    } else if (usageRate >= 0.8) {
      status = 'Dikkat (%80+)';
    }

    return {
      ...b,
      rowNumber,
      periodLabel: getPeriodLabel(b.period),
      actualSpend,
      remainingBudget,
      varianceAmount,
      varianceRate,
      usageRate,
      transactionCount,
      status,
    };
  });

  // Step 4: Monthly Summaries
  const monthlySummaries: MonthlySummary[] = PERIODS.map((p) => {
    const pBudgets = evaluatedBudgets.filter((b) => b.period === p.key);
    const pTxs = evaluatedTransactions.filter((t) => t.period === p.key && !t.hasError);
    const planned = pBudgets.reduce((acc, b) => acc + b.plannedLimit, 0);
    const actual = pTxs.reduce((acc, t) => acc + t.totalInclVat, 0);
    const netBeforeVat = pTxs.reduce((acc, t) => acc + t.subtotalAfterDiscount, 0);
    const vatTotal = pTxs.reduce((acc, t) => acc + t.vatAmount, 0);
    const discountSaved = pTxs.reduce((acc, t) => acc + t.discountAmount, 0);

    return {
      period: p.key,
      periodLabel: p.label,
      planned,
      actual,
      netBeforeVat,
      vatTotal,
      discountSaved,
      remaining: planned - actual,
      usageRate: planned > 0 ? actual / planned : 0,
      txCount: pTxs.length,
    };
  });

  // Step 5: Category Summaries
  const categorySummaries: CategorySummary[] = CATEGORIES.map((cat) => {
    const cBudgets = evaluatedBudgets.filter((b) => b.category === cat);
    const cTxs = evaluatedTransactions.filter((t) => t.category === cat && !t.hasError);
    const cMats = evaluatedMaterials.filter((m) => m.category === cat);
    const planned = cBudgets.reduce((acc, b) => acc + b.plannedLimit, 0);
    const actual = cTxs.reduce((acc, t) => acc + t.totalInclVat, 0);
    const usageRate = planned > 0 ? actual / planned : 0;

    let status: BudgetStatus = 'Bütçe İçi';
    if (planned <= 0) status = 'Limit Tanımsız';
    else if (usageRate > 1) status = 'Bütçe Aşımı';
    else if (usageRate >= 0.8) status = 'Dikkat (%80+)';

    return {
      category: cat,
      planned,
      actual,
      remaining: planned - actual,
      usageRate,
      materialCount: cMats.length,
      txCount: cTxs.length,
      status,
    };
  });

  const plannedBudget = evaluatedBudgets.reduce((acc, b) => acc + b.plannedLimit, 0);
  const actualSpend = evaluatedTransactions.reduce((acc, t) => acc + t.totalInclVat, 0);
  const remainingBudget = plannedBudget - actualSpend;
  const usageRate = plannedBudget > 0 ? actualSpend / plannedBudget : 0;
  const varianceRate = plannedBudget > 0 ? (actualSpend - plannedBudget) / plannedBudget : 0;

  return {
    materials: evaluatedMaterials,
    transactions: evaluatedTransactions,
    budgets: evaluatedBudgets,
    monthlySummaries,
    categorySummaries,
    totals: {
      plannedBudget,
      actualSpend,
      remainingBudget,
      varianceRate,
      usageRate,
      totalDiscountSaved: evaluatedTransactions.reduce((acc, t) => acc + t.discountAmount, 0),
      totalVatPaid: evaluatedTransactions.reduce((acc, t) => acc + t.vatAmount, 0),
      totalNetSpend: evaluatedTransactions.reduce((acc, t) => acc + t.subtotalAfterDiscount, 0),
      criticalStockCount: evaluatedMaterials.filter((m) => m.stockStatus === 'Kritik Stok').length,
      overBudgetRowCount: evaluatedBudgets.filter((b) => b.status === 'Bütçe Aşımı').length,
      warningBudgetRowCount: evaluatedBudgets.filter((b) => b.status === 'Dikkat (%80+)').length,
      errorTxCount: evaluatedTransactions.filter((t) => t.hasError).length,
      totalInventoryValue: evaluatedMaterials.reduce((acc, m) => acc + m.stockValueExclVat, 0),
      totalTxCount: evaluatedTransactions.length,
    },
  };
}

export function buildCellInfo(
  sheet: SheetId,
  colKey: string,
  rowNumber: number,
  valueDisplay: string,
  rawValue?: string
): ActiveCellInfo {
  const r = rowNumber;
  const cellRef = `${colKey}${r}`;

  if (sheet === 'Malzeme_Listesi') {
    const map: Record<string, Omit<ActiveCellInfo, 'sheet' | 'cellRef' | 'valueDisplay'>> = {
      A: {
        columnLabel: 'Malzeme Kodu (Anahtar)',
        formulaEN: rawValue ?? '',
        formulaTR: rawValue ?? '',
        description: 'VLOOKUP / DÜŞEYARA aramalarında kullanılan benzersiz malzeme kodu.',
      },
      G: {
        columnLabel: 'KDV Dahil Birim Fiyat',
        formulaEN: `=E${r}*(1+F${r})`,
        formulaTR: `=E${r}*(1+F${r})`,
        description: 'KDV hariç birim fiyat üzerine ilgili satırın KDV oranını ekler.',
      },
      I: {
        columnLabel: 'Toplam Alınan Miktar',
        formulaEN: `=SUMPRODUCT(($Satin_Alma_Hareketleri.$D$2:$D$100=A${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$H$2:$H$100)`,
        formulaTR: `=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$D$2:$D$100=A${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$H$2:$H$100)`,
        description: 'Satın alma hareketleri sayfasından bu malzemeye ait tüm giriş miktarlarını toplar.',
      },
      J: {
        columnLabel: 'Toplam Sarf Çıkışı',
        formulaEN: `=SUMPRODUCT(($Satin_Alma_Hareketleri.$D$2:$D$100=A${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Sarf Çıkışı")*$Satin_Alma_Hareketleri.$H$2:$H$100)`,
        formulaTR: `=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$D$2:$D$100=A${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Sarf Çıkışı")*$Satin_Alma_Hareketleri.$H$2:$H$100)`,
        description: 'Atölyede projelere harcanan sarf çıkış miktarlarını toplar.',
      },
      K: {
        columnLabel: 'Mevcut Stok',
        formulaEN: `=H${r}+I${r}-J${r}`,
        formulaTR: `=H${r}+I${r}-J${r}`,
        description: 'Başlangıç stoku ile satın alınan miktarı toplar, sarf çıkışını düşer.',
      },
      M: {
        columnLabel: 'Stok Durumu (Koşullu)',
        formulaEN: `=IF(K${r}<=L${r};"Kritik Stok";IF(K${r}<=L${r}*1,35;"Sınırda";"Yeterli"))`,
        formulaTR: `=EĞER(K${r}<=L${r};"Kritik Stok";EĞER(K${r}<=L${r}*1,35;"Sınırda";"Yeterli"))`,
        description: 'Mevcut stoku kritik eşik değeriyle karşılaştırarak uyarı etiketi üretir.',
      },
      N: {
        columnLabel: 'Kümülatif Harcama (KDV Dahil)',
        formulaEN: `=SUMIF($Satin_Alma_Hareketleri.$D$2:$D$100;A${r};$Satin_Alma_Hareketleri.$N$2:$N$100)`,
        formulaTR: `=ETOPLA($Satin_Alma_Hareketleri.$D$2:$D$100;A${r};$Satin_Alma_Hareketleri.$N$2:$N$100)`,
        description: 'Bu malzeme kodu için gerçekleşen toplam KDV dahil satın alma maliyetini toplar.',
      },
    };
    const meta = map[colKey] ?? {
      columnLabel: `Sütun ${colKey}`,
      formulaEN: rawValue ?? valueDisplay,
      formulaTR: rawValue ?? valueDisplay,
      description: 'Kullanıcı tarafından girilen/düzenlenebilen veri hücresi.',
    };
    return { sheet, cellRef, valueDisplay, ...meta };
  }

  if (sheet === 'Satin_Alma_Hareketleri') {
    const map: Record<string, Omit<ActiveCellInfo, 'sheet' | 'cellRef' | 'valueDisplay'>> = {
      E: {
        columnLabel: 'Malzeme Adı (Düşey Arama)',
        formulaEN: `=IF(D${r}="";"";IF(ISNA(VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;2;0));"HATA: Kod Bulunamadı";VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;2;0)))`,
        formulaTR: `=EĞER(D${r}="";"";EĞER(EYOKSA(DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;2;0));"HATA: Kod Bulunamadı";DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;2;0)))`,
        description: 'Malzeme kodunu katalogda arar; kod yoksa #YOK hatasını yakalayıp uyarı metni gösterir.',
      },
      F: {
        columnLabel: 'Kategori (Düşey Arama)',
        formulaEN: `=IF(ISNA(VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;3;0));"Tanımsız";VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;3;0))`,
        formulaTR: `=EĞER(EYOKSA(DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;3;0));"Tanımsız";DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;3;0))`,
        description: 'Aylık bütçe gruplaması için malzemenin kategorisini katalogdan otomatik çeker.',
      },
      I: {
        columnLabel: 'Birim Fiyat (KDV Hariç)',
        formulaEN: `=IF(ISNA(VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;5;0));0;VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;5;0))`,
        formulaTR: `=EĞER(EYOKSA(DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;5;0));0;DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;5;0))`,
        description: 'Katalogdaki güncel KDV hariç birim fiyatı otomatik getirir.',
      },
      K: {
        columnLabel: 'Ara Toplam (İskontolu)',
        formulaEN: `=IF(C${r}="Sarf Çıkışı";0;IF(H${r}<=0;0;H${r}*I${r}*(1-J${r})))`,
        formulaTR: `=EĞER(C${r}="Sarf Çıkışı";0;EĞER(H${r}<=0;0;H${r}*I${r}*(1-J${r})))`,
        description: 'Yalnızca Satın Alma işlemlerinde miktar x birim fiyat x (1 - iskonto) tutarını hesaplar.',
      },
      M: {
        columnLabel: 'KDV Tutarı',
        formulaEN: `=K${r}*L${r}`,
        formulaTR: `=K${r}*L${r}`,
        description: 'İskonto düşülmüş matrah üzerinden KDV tutarını hesaplar.',
      },
      N: {
        columnLabel: 'Genel Toplam (KDV Dahil)',
        formulaEN: `=K${r}+M${r}`,
        formulaTR: `=K${r}+M${r}`,
        description: 'Satırın bütçeye yansıyan net KDV dahil toplam tutarıdır.',
      },
      P: {
        columnLabel: 'Dönem Anahtarı (YYYY-AA)',
        formulaEN: `=TEXT(B${r};"yyyy-aa")`,
        formulaTR: `=METNEÇEVİR(B${r};"yyyy-aa")`,
        description: 'Tarih alanından Aylık Bütçe Karşılaştırma sayfası için dönem anahtarı üretir.',
      },
      Q: {
        columnLabel: 'Hata Kontrolü',
        formulaEN: `=IF(ISNA(VLOOKUP(D${r};$Malzeme_Listesi.$A$2:$N$50;1;0));"HATA: Geçersiz Kod";IF(H${r}<=0;"HATA: Miktar <= 0";IF(OR(J${r}<0;J${r}>0,5);"UYARI: İskonto Kontrolü";"Geçerli")))`,
        formulaTR: `=EĞER(EYOKSA(DÜŞEYARA(D${r};$Malzeme_Listesi.$A$2:$N$50;1;0));"HATA: Geçersiz Kod";EĞER(H${r}<=0;"HATA: Miktar <= 0";EĞER(YADA(J${r}<0;J${r}>0,5);"UYARI: İskonto Kontrolü";"Geçerli")))`,
        description: 'Eksik/hatalı SKU, sıfır/negatif miktar ve olağandışı iskonto oranlarını yakalar.',
      },
    };
    const meta = map[colKey] ?? {
      columnLabel: `Sütun ${colKey}`,
      formulaEN: rawValue ?? valueDisplay,
      formulaTR: rawValue ?? valueDisplay,
      description: 'Kullanıcı giriş alanı (Veri Geçerliliği kuralı ile korunur).',
    };
    return { sheet, cellRef, valueDisplay, ...meta };
  }

  if (sheet === 'Aylik_Butce_Karsilastirma') {
    const map: Record<string, Omit<ActiveCellInfo, 'sheet' | 'cellRef' | 'valueDisplay'>> = {
      D: {
        columnLabel: 'Gerçekleşen Harcama',
        formulaEN: `=SUMPRODUCT(($Satin_Alma_Hareketleri.$P$2:$P$100=A${r})*($Satin_Alma_Hareketleri.$F$2:$F$100=B${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$N$2:$N$100)`,
        formulaTR: `=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$P$2:$P$100=A${r})*($Satin_Alma_Hareketleri.$F$2:$F$100=B${r})*($Satin_Alma_Hareketleri.$C$2:$C$100="Satın Alma")*$Satin_Alma_Hareketleri.$N$2:$N$100)`,
        description: 'OpenOffice Calc çoklu ölçüt toplamı: ilgili ay ve kategorideki tüm satın almaları toplar.',
      },
      E: {
        columnLabel: 'Kalan Bütçe',
        formulaEN: `=C${r}-D${r}`,
        formulaTR: `=C${r}-D${r}`,
        description: 'Planlanan aylık limitten gerçekleşen harcamayı çıkarır (negatif ise bütçe aşılmıştır).',
      },
      F: {
        columnLabel: 'Sapma Oranı',
        formulaEN: `=IF(C${r}=0;0;(D${r}-C${r})/C${r})`,
        formulaTR: `=EĞER(C${r}=0;0;(D${r}-C${r})/C${r})`,
        description: 'Planlanan bütçeye göre yüzdesel sapmayı gösterir (+ değer aşım, - değer tasarruftur).',
      },
      G: {
        columnLabel: 'Bütçe Kullanım %',
        formulaEN: `=IF(C${r}=0;0;D${r}/C${r})`,
        formulaTR: `=EĞER(C${r}=0;0;D${r}/C${r})`,
        description: 'Koşullu biçimlendirme eşiklerini (%80 ve %100) tetikleyen kullanım oranı.',
      },
      H: {
        columnLabel: 'İşlem Adedi',
        formulaEN: `=SUMPRODUCT(($Satin_Alma_Hareketleri.$P$2:$P$100=A${r})*($Satin_Alma_Hareketleri.$F$2:$F$100=B${r}))`,
        formulaTR: `=TOPLA.ÇARPIM(($Satin_Alma_Hareketleri.$P$2:$P$100=A${r})*($Satin_Alma_Hareketleri.$F$2:$F$100=B${r}))`,
        description: 'İlgili ay ve kategoriye ait toplam hareket sayısını sayar (COUNTIF çoklu koşul mantığı).',
      },
      I: {
        columnLabel: 'Bütçe Durumu (Koşullu)',
        formulaEN: `=IF(C${r}<=0;"Limit Tanımsız";IF(G${r}>1;"Bütçe Aşımı";IF(G${r}>=0,8;"Dikkat (%80+)";"Bütçe İçi")))`,
        formulaTR: `=EĞER(C${r}<=0;"Limit Tanımsız";EĞER(G${r}>1;"Bütçe Aşımı";EĞER(G${r}>=0,8;"Dikkat (%80+)";"Bütçe İçi")))`,
        description: 'Üç kademeli koşullu biçimlendirme etiketini otomatik atar.',
      },
    };
    const meta = map[colKey] ?? {
      columnLabel: `Sütun ${colKey}`,
      formulaEN: rawValue ?? valueDisplay,
      formulaTR: rawValue ?? valueDisplay,
      description: 'Düzenlenebilir aylık bütçe limiti veya dönem parametresi.',
    };
    return { sheet, cellRef, valueDisplay, ...meta };
  }

  return {
    sheet,
    cellRef,
    columnLabel: 'Özet KPI Hücresi',
    valueDisplay,
    formulaEN: rawValue ?? `=SUM($Aylik_Butce_Karsilastirma.$D$2:$D$16)`,
    formulaTR: rawValue ?? `=TOPLA($Aylik_Butce_Karsilastirma.$D$2:$D$16)`,
    description: 'Diğer çalışma sayfalarından dinamik olarak beslenen yönetici özet metriği.',
  };
}
