import { useMemo, useState } from 'react';
import { PERIODS } from '../data/initialData';
import { ActiveCellInfo, BudgetStatus, EvaluatedBudgetRow } from '../types/workbook';
import { buildCellInfo, formatPct, formatTRY } from '../utils/calcEngine';

interface AylikButceKarsilastirmaProps {
  budgets: EvaluatedBudgetRow[];
  onUpdateLimit: (id: string, plannedLimit: number) => void;
  onSelectCell: (info: ActiveCellInfo) => void;
  selectedCellRef: string | null;
}

export function AylikButceKarsilastirma({
  budgets,
  onUpdateLimit,
  onSelectCell,
  selectedCellRef,
}: AylikButceKarsilastirmaProps) {
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return budgets.filter((b) => {
      if (periodFilter !== 'ALL' && b.period !== periodFilter) return false;
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      return true;
    });
  }, [budgets, periodFilter, statusFilter]);

  const totals = useMemo(() => {
    const planned = filtered.reduce((a, b) => a + b.plannedLimit, 0);
    const actual = filtered.reduce((a, b) => a + b.actualSpend, 0);
    const txCount = filtered.reduce((a, b) => a + b.transactionCount, 0);
    const remaining = planned - actual;
    const usage = planned > 0 ? actual / planned : 0;
    const variance = planned > 0 ? (actual - planned) / planned : 0;
    return { planned, actual, remaining, usage, variance, txCount };
  }, [filtered]);

  const selectCell = (col: string, rowNumber: number, val: string, raw?: string) => {
    onSelectCell(buildCellInfo('Aylik_Butce_Karsilastirma', col, rowNumber, val, raw));
  };

  const statusCellClass = (status: BudgetStatus) => {
    if (status === 'Bütçe Aşımı') return 'bg-red-100 text-red-800 font-semibold';
    if (status === 'Dikkat (%80+)') return 'bg-amber-100 text-amber-800 font-semibold';
    if (status === 'Bütçe İçi') return 'bg-emerald-50 text-emerald-800 font-medium';
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setPeriodFilter('ALL')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                periodFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tüm Aylar
            </button>
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriodFilter(p.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  periodFilter === p.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
            aria-label="Durum Filtresi"
          >
            <option value="ALL">Tüm Durumlar</option>
            <option value="Bütçe Aşımı">Bütçe Aşımı (&gt;%100)</option>
            <option value="Dikkat (%80+)">Dikkat (%80–%100)</option>
            <option value="Bütçe İçi">Bütçe İçi (&lt;%80)</option>
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Koşullu biçimlendirmeyi test etmek için{' '}
          <span className="font-medium text-slate-800">Planlanan Limit</span> hücrelerini doğrudan düzenleyebilirsiniz
        </div>
      </div>

      {/* Budget Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto calc-grid-scroll">
          <table className="w-full text-xs border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-mono text-slate-500">
                <th className="w-9 py-1 text-center border-r border-slate-200 bg-slate-200/70">#</th>
                {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((col) => (
                  <th
                    key={col}
                    className="py-1 px-2 text-center font-medium border-r border-slate-200 last:border-r-0"
                  >
                    {col}
                  </th>
                ))}
                <th className="py-1 px-2 text-center font-medium">Görsel İlerleme</th>
              </tr>

              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <td className="py-2 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  1
                </td>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">Dönem</th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">Kategori</th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200">
                  Planlanan Limit (₺)
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Gerçekleşen (₺)
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Kalan Bütçe (₺)
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Sapma %
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Kullanım %
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  İşlem
                </th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200 bg-blue-50/40">
                  Bütçe Durumu
                </th>
                <th className="py-2 px-2.5 text-left font-semibold min-w-[140px]">Doluluk</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {filtered.map((b) => {
                const r = b.rowNumber;
                const cellActive = (col: string) =>
                  selectedCellRef === `${col}${r}` ? 'ring-2 ring-inset ring-blue-600' : '';
                const barWidth = Math.min(100, Math.round(b.usageRate * 100));
                const barColor =
                  b.status === 'Bütçe Aşımı'
                    ? 'bg-red-600'
                    : b.status === 'Dikkat (%80+)'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

                return (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-1.5 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-50">
                      {r}
                    </td>
                    <td
                      onClick={() => selectCell('A', r, b.period, b.period)}
                      className={`py-1.5 px-2.5 font-mono text-slate-700 border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('A')}`}
                    >
                      {b.periodLabel}
                    </td>
                    <td
                      onClick={() => selectCell('B', r, b.category, b.category)}
                      className={`py-1.5 px-2.5 text-slate-900 font-medium border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('B')}`}
                    >
                      {b.category}
                    </td>
                    <td
                      onClick={() =>
                        selectCell('C', r, formatTRY(b.plannedLimit), String(b.plannedLimit))
                      }
                      className={`py-1 px-1.5 border-r border-slate-200 text-right ${cellActive('C')}`}
                    >
                      <input
                        type="number"
                        min={0}
                        step="100"
                        value={b.plannedLimit}
                        onChange={(e) =>
                          onUpdateLimit(b.id, Math.max(0, Number(e.target.value) || 0))
                        }
                        aria-label={`${b.periodLabel} ${b.category} bütçe limiti`}
                        className="w-24 text-right font-mono tabular-nums px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </td>
                    <td
                      onClick={() => selectCell('D', r, formatTRY(b.actualSpend))}
                      className={`py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-900 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('D')}`}
                    >
                      {formatTRY(b.actualSpend)}
                    </td>
                    <td
                      onClick={() => selectCell('E', r, formatTRY(b.remainingBudget))}
                      className={`py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${
                        b.remainingBudget < 0 ? 'text-red-700' : 'text-emerald-700'
                      } ${cellActive('E')}`}
                    >
                      {formatTRY(b.remainingBudget)}
                    </td>
                    <td
                      onClick={() => selectCell('F', r, formatPct(b.varianceRate))}
                      className={`py-1.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${
                        b.varianceRate > 0 ? 'text-red-700' : 'text-slate-600'
                      } ${cellActive('F')}`}
                    >
                      {b.varianceRate > 0 ? `+${formatPct(b.varianceRate)}` : formatPct(b.varianceRate)}
                    </td>
                    <td
                      onClick={() => selectCell('G', r, formatPct(b.usageRate))}
                      className={`py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('G')}`}
                    >
                      {formatPct(b.usageRate)}
                    </td>
                    <td
                      onClick={() => selectCell('H', r, String(b.transactionCount))}
                      className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-600 border-r border-slate-200 bg-blue-50/20 cursor-pointer ${cellActive('H')}`}
                    >
                      {b.transactionCount}
                    </td>
                    <td
                      onClick={() => selectCell('I', r, b.status)}
                      className={`py-1.5 px-2.5 border-r border-slate-200 cursor-pointer whitespace-nowrap ${statusCellClass(
                        b.status
                      )} ${cellActive('I')}`}
                    >
                      {b.status}
                    </td>
                    <td className="py-1.5 px-2.5">
                      <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${barColor}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold text-slate-900">
                <td className="py-2 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  Σ
                </td>
                <td colSpan={2} className="py-2 px-2.5 border-r border-slate-200">
                  Toplam ({filtered.length} bütçe satırı)
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.planned)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.actual)}
                </td>
                <td
                  className={`py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap ${
                    totals.remaining < 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {formatTRY(totals.remaining)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {totals.variance > 0 ? `+${formatPct(totals.variance)}` : formatPct(totals.variance)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatPct(totals.usage)}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-200">
                  {totals.txCount}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
