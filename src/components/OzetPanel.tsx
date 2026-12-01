import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { PERIODS } from '../data/initialData';
import {
  ActiveCellInfo,
  EvaluatedWorkbook,
  SheetId,
  WhatIfScenario,
} from '../types/workbook';
import {
  buildCellInfo,
  evaluateWorkbook,
  formatNum,
  formatPct,
  formatTRY,
} from '../utils/calcEngine';
import {
  CategoryBreakdownChart,
  CostCompositionChart,
  MonthlyBudgetChart,
} from './Charts';

interface OzetPanelProps {
  workbook: EvaluatedWorkbook;
  rawMaterials: Parameters<typeof evaluateWorkbook>[0];
  rawTransactions: Parameters<typeof evaluateWorkbook>[1];
  rawBudgets: Parameters<typeof evaluateWorkbook>[2];
  onSelectCell: (info: ActiveCellInfo) => void;
  onNavigateSheet: (sheet: SheetId) => void;
}

const DEFAULT_SCENARIO: WhatIfScenario = {
  priceShiftPct: 0,
  discountBoostPct: 0,
  vatOverride: 'Mevcut',
};

export function OzetPanel({
  workbook,
  rawMaterials,
  rawTransactions,
  rawBudgets,
  onSelectCell,
  onNavigateSheet,
}: OzetPanelProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('ALL');
  const [scenario, setScenario] = useState<WhatIfScenario>(DEFAULT_SCENARIO);

  const isScenarioActive =
    scenario.priceShiftPct !== 0 ||
    scenario.discountBoostPct !== 0 ||
    scenario.vatOverride !== 'Mevcut';

  const simulatedWorkbook = useMemo(() => {
    if (!isScenarioActive) return workbook;
    return evaluateWorkbook(rawMaterials, rawTransactions, rawBudgets, scenario);
  }, [workbook, rawMaterials, rawTransactions, rawBudgets, scenario, isScenarioActive]);

  const activeData = simulatedWorkbook;

  const filteredTotals = useMemo(() => {
    if (selectedPeriod === 'ALL') return activeData.totals;

    const pBudgets = activeData.budgets.filter((b) => b.period === selectedPeriod);
    const pTxs = activeData.transactions.filter(
      (t) => t.period === selectedPeriod && !t.hasError
    );
    const plannedBudget = pBudgets.reduce((a, b) => a + b.plannedLimit, 0);
    const actualSpend = pTxs.reduce((a, t) => a + t.totalInclVat, 0);
    const remainingBudget = plannedBudget - actualSpend;
    const usageRate = plannedBudget > 0 ? actualSpend / plannedBudget : 0;
    const varianceRate = plannedBudget > 0 ? (actualSpend - plannedBudget) / plannedBudget : 0;

    return {
      ...activeData.totals,
      plannedBudget,
      actualSpend,
      remainingBudget,
      usageRate,
      varianceRate,
      overBudgetRowCount: pBudgets.filter((b) => b.status === 'Bütçe Aşımı').length,
      warningBudgetRowCount: pBudgets.filter((b) => b.status === 'Dikkat (%80+)').length,
      totalDiscountSaved: pTxs.reduce((a, t) => a + t.discountAmount, 0),
      totalVatPaid: pTxs.reduce((a, t) => a + t.vatAmount, 0),
      totalNetSpend: pTxs.reduce((a, t) => a + t.subtotalAfterDiscount, 0),
      totalTxCount: pTxs.length,
    };
  }, [activeData, selectedPeriod]);

  const filteredCategorySummaries = useMemo(() => {
    if (selectedPeriod === 'ALL') return activeData.categorySummaries;
    return activeData.budgets
      .filter((b) => b.period === selectedPeriod)
      .map((b) => ({
        category: b.category,
        planned: b.plannedLimit,
        actual: b.actualSpend,
        remaining: b.remainingBudget,
        usageRate: b.usageRate,
        materialCount: activeData.materials.filter((m) => m.category === b.category).length,
        txCount: b.transactionCount,
        status: b.status,
      }));
  }, [activeData, selectedPeriod]);

  const overOrWarnBudgets = activeData.budgets.filter(
    (b) =>
      (selectedPeriod === 'ALL' || b.period === selectedPeriod) &&
      (b.status === 'Bütçe Aşımı' || b.status === 'Dikkat (%80+)')
  );

  const criticalMaterials = activeData.materials.filter(
    (m) => m.stockStatus === 'Kritik Stok' || m.stockStatus === 'Sınırda'
  );

  const topCostMaterials = [...activeData.materials]
    .sort((a, b) => b.totalSpendInclVat - a.totalSpendInclVat)
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      {/* Period Selector & Scenario Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setSelectedPeriod('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedPeriod === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tüm Dönemler (Q4)
          </button>
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setSelectedPeriod(p.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedPeriod === p.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-2">
          <span>Enes Öztürk Atölye &amp; Tasarım Operasyonu</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{activeData.materials.length} Malzeme Kalemi</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{filteredTotals.totalTxCount} Hareket</span>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() =>
            onSelectCell(
              buildCellInfo(
                'Ozet_Panel',
                'B',
                2,
                formatTRY(filteredTotals.plannedBudget),
                '=SUM($Aylik_Butce_Karsilastirma.$C$2:$C$16)'
              )
            )
          }
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">Planlanan Bütçe Limiti</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {formatTRY(filteredTotals.plannedBudget)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            {selectedPeriod === 'ALL' ? '3 aylık toplam tavan' : 'Seçili ay bütçe tavanı'}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectCell(
              buildCellInfo(
                'Ozet_Panel',
                'D',
                2,
                formatTRY(filteredTotals.actualSpend),
                '=SUM($Satin_Alma_Hareketleri.$N$2:$N$100)'
              )
            )
          }
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">
            Gerçekleşen Harcama (KDV Dahil)
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {formatTRY(filteredTotals.actualSpend)}
          </div>
          <div className="text-xs mt-1.5 tabular-nums flex items-center gap-2">
            <span
              className={`font-semibold ${
                filteredTotals.usageRate > 1
                  ? 'text-red-700'
                  : filteredTotals.usageRate >= 0.8
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              Kullanım {formatPct(filteredTotals.usageRate)}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-slate-500">Net {formatTRY(filteredTotals.totalNetSpend)}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectCell(
              buildCellInfo(
                'Ozet_Panel',
                'F',
                2,
                formatTRY(filteredTotals.remainingBudget),
                '=B2-D2'
              )
            )
          }
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">Kalan Bütçe / Sapma</div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              filteredTotals.remainingBudget < 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatTRY(filteredTotals.remainingBudget)}
          </div>
          <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {filteredTotals.remainingBudget < 0 ? 'Bütçe aşımı mevcut' : 'Bütçe içi kalan pay'} ·{' '}
            Sapma {formatPct(filteredTotals.varianceRate)}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectCell(
              buildCellInfo(
                'Ozet_Panel',
                'H',
                2,
                `${filteredTotals.overBudgetRowCount} Aşım / ${filteredTotals.criticalStockCount} Kritik`,
                '=COUNTIF($Malzeme_Listesi.$M$2:$M$50;"Kritik Stok")'
              )
            )
          }
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500">Risk &amp; Stok Uyarı Sayacı</div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {filteredTotals.overBudgetRowCount + filteredTotals.criticalStockCount} Uyarı
          </div>
          <div className="text-xs mt-1.5 flex items-center gap-2 tabular-nums">
            <span className={filteredTotals.overBudgetRowCount > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}>
              {filteredTotals.overBudgetRowCount} Bütçe Aşımı
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className={filteredTotals.criticalStockCount > 0 ? 'text-amber-700 font-semibold' : 'text-slate-600'}>
              {filteredTotals.criticalStockCount} Kritik Stok
            </span>
          </div>
        </button>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <MonthlyBudgetChart data={activeData.monthlySummaries} />
        </div>
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-5">
          <CategoryBreakdownChart data={filteredCategorySummaries} />
          <div className="border-t border-slate-100 pt-4">
            <CostCompositionChart
              data={
                selectedPeriod === 'ALL'
                  ? activeData.monthlySummaries
                  : activeData.monthlySummaries.filter((m) => m.period === selectedPeriod)
              }
            />
          </div>
        </div>
      </div>

      {/* What-If / Maliyet Duyarlılık Simülatörü */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-700" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Maliyet &amp; Bütçe Duyarlılık Simülatörü (What-If Analizi)
              </h3>
              <p className="text-xs text-slate-500">
                Ana kayıtları bozmadan tedarikçi fiyat artışı, ek iskonto veya KDV oranı değişiminin bütçeye etkisini test edin
              </p>
            </div>
          </div>

          {isScenarioActive && (
            <button
              type="button"
              onClick={() => setScenario(DEFAULT_SCENARIO)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Simülasyonu Sıfırla
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-price" className="font-medium text-slate-700">
                Birim Fiyat Değişimi
              </label>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {scenario.priceShiftPct > 0 ? `+${scenario.priceShiftPct}%` : `${scenario.priceShiftPct}%`}
              </span>
            </div>
            <input
              id="sim-price"
              type="range"
              min={-20}
              max={40}
              step={5}
              value={scenario.priceShiftPct}
              onChange={(e) =>
                setScenario((s) => ({ ...s, priceShiftPct: Number(e.target.value) }))
              }
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>-20%</span>
              <span>0%</span>
              <span>+40%</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-discount" className="font-medium text-slate-700">
                Ek Tedarikçi İskontosu
              </label>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                +{scenario.discountBoostPct}%
              </span>
            </div>
            <input
              id="sim-discount"
              type="range"
              min={0}
              max={15}
              step={1}
              value={scenario.discountBoostPct}
              onChange={(e) =>
                setScenario((s) => ({ ...s, discountBoostPct: Number(e.target.value) }))
              }
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>0%</span>
              <span>+7%</span>
              <span>+15%</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-700">KDV Senaryosu</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-md border border-slate-200">
              {(['Mevcut', '10', '20'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setScenario((s) => ({ ...s, vatOverride: opt }))}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    scenario.vatOverride === opt
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt === 'Mevcut' ? 'Mevcut' : `%${opt} Sabit`}
                </button>
              ))}
            </div>
            {isScenarioActive && (
              <div className="text-xs font-medium text-blue-800 tabular-nums mt-0.5">
                Simülasyon farkı:{' '}
                <span className="font-mono">
                  {formatTRY(simulatedWorkbook.totals.actualSpend - workbook.totals.actualSpend)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Actionable Alerts & Top Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Budget & Stock Warnings */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900">
                Aktif Bütçe Aşımı ve Kritik Stok Uyarıları
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSheet('Aylik_Butce_Karsilastirma')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              Bütçe Tablosuna Git
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {overOrWarnBudgets.length === 0 && criticalMaterials.length === 0 ? (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md p-3">
              Tüm dönem ve kategoriler bütçe limiti dahilinde, kritik stok uyarısı yok.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {overOrWarnBudgets.map((b) => (
                <div
                  key={b.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {b.periodLabel} · {b.category}
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      Limit {formatTRY(b.plannedLimit)} · Harcanan {formatTRY(b.actualSpend)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div
                      className={`font-semibold ${
                        b.status === 'Bütçe Aşımı' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {b.status}
                    </div>
                    <div className="font-mono text-slate-600">
                      {formatPct(b.usageRate)}
                    </div>
                  </div>
                </div>
              ))}

              {criticalMaterials.map((m) => (
                <div
                  key={m.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      <span className="font-mono text-slate-600 mr-1.5">{m.code}</span>
                      {m.name}
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      Mevcut: {formatNum(m.currentStock)} {m.unit} · Kritik Eşik:{' '}
                      {formatNum(m.criticalThreshold)} {m.unit}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-semibold ${
                        m.stockStatus === 'Kritik Stok' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {m.stockStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top 5 Cost Materials */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              En Yüksek Maliyetli İlk 5 Malzeme Kalemi
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSheet('Malzeme_Listesi')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              Malzeme Kataloğu
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left font-medium py-2 pr-2">Kod</th>
                  <th className="text-left font-medium py-2 px-2">Malzeme</th>
                  <th className="text-right font-medium py-2 px-2">Alınan</th>
                  <th className="text-right font-medium py-2 pl-2">Toplam (KDV Dahil)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topCostMaterials.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 font-mono text-slate-600 whitespace-nowrap">
                      {m.code}
                    </td>
                    <td className="py-2.5 px-2 text-slate-900 font-medium">{m.name}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatNum(m.purchasedQty)} {m.unit}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatTRY(m.totalSpendInclVat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
