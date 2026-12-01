import { useState } from 'react';
import { CategorySummary, MonthlySummary } from '../types/workbook';
import { formatPct, formatTRY } from '../utils/calcEngine';

interface MonthlyChartProps {
  data: MonthlySummary[];
}

export function MonthlyBudgetChart({ data }: MonthlyChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.planned, d.actual])
  );
  const yCeiling = Math.ceil(maxVal / 5000) * 5000;
  const chartHeight = 200;
  const chartWidth = 520;
  const padLeft = 58;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const groupWidth = innerW / Math.max(1, data.length);
  const barWidth = Math.min(38, groupWidth * 0.28);

  const activeItem = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Aylık Planlanan Bütçe ve Gerçekleşen Harcama
          </h3>
          <p className="text-xs text-slate-500">
            KDV dahil gerçekleşen harcama, aylık limit ile karşılaştırmalı
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
            Planlanan Limit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" />
            Bütçe İçi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
            Bütçe Aşımı
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Aylık bütçe ve harcama grafiği"
        >
          {yTicks.map((t) => {
            const y = padTop + innerH * (1 - t);
            const labelVal = Math.round(yCeiling * t);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={t === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {labelVal === 0 ? '0 ₺' : `${(labelVal / 1000).toFixed(0)}k ₺`}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + groupWidth * idx + groupWidth / 2;
            const plannedH = (d.planned / yCeiling) * innerH;
            const actualH = (d.actual / yCeiling) * innerH;
            const isOver = d.actual > d.planned;
            const isWarn = !isOver && d.usageRate >= 0.8;
            const actualColor = isOver
              ? '#dc2626'
              : isWarn
              ? '#d97706'
              : '#1d4ed8';

            return (
              <g
                key={d.period}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={centerX - groupWidth * 0.42}
                  y={padTop}
                  width={groupWidth * 0.84}
                  height={innerH}
                  fill={hoveredIdx === idx ? '#f8fafc' : 'transparent'}
                  rx={4}
                />
                <rect
                  x={centerX - barWidth - 3}
                  y={padTop + innerH - plannedH}
                  width={barWidth}
                  height={Math.max(2, plannedH)}
                  rx={3}
                  fill="#cbd5e1"
                />
                <rect
                  x={centerX + 3}
                  y={padTop + innerH - actualH}
                  width={barWidth}
                  height={Math.max(2, actualH)}
                  rx={3}
                  fill={actualColor}
                />
                <text
                  x={centerX}
                  y={padTop + innerH + 18}
                  textAnchor="middle"
                  className="fill-slate-700 text-[11px] font-medium"
                >
                  {d.periodLabel}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-2 min-h-[28px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
          {activeItem ? (
            <>
              <span className="font-semibold text-slate-800">{activeItem.periodLabel}</span>
              <span className="text-slate-600">
                Planlanan: <strong className="font-mono text-slate-900">{formatTRY(activeItem.planned)}</strong>
              </span>
              <span className="text-slate-600">
                Gerçekleşen: <strong className="font-mono text-slate-900">{formatTRY(activeItem.actual)}</strong>
              </span>
              <span
                className={`font-semibold ${
                  activeItem.actual > activeItem.planned
                    ? 'text-red-700'
                    : activeItem.usageRate >= 0.8
                    ? 'text-amber-700'
                    : 'text-emerald-700'
                }`}
              >
                Kullanım: {formatPct(activeItem.usageRate)} ({activeItem.remaining >= 0 ? 'Kalan ' : 'Aşım '}
                {formatTRY(Math.abs(activeItem.remaining))})
              </span>
            </>
          ) : (
            <span className="text-slate-500">
              Detaylı tutar ve sapma oranını görmek için ay sütununun üzerine gelin.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface CategoryChartProps {
  data: CategorySummary[];
}

export function CategoryBreakdownChart({ data }: CategoryChartProps) {
  const sorted = [...data].sort((a, b) => b.actual - a.actual);
  const maxVal = Math.max(1, ...sorted.flatMap((d) => [d.planned, d.actual]));

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">
          Kategori Bazlı Bütçe Kullanımı ve Sapma
        </h3>
        <p className="text-xs text-slate-500">
          Tüm dönem toplamında kategorilerin planlanan limitlere göre doluluk oranı
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {sorted.map((item) => {
          const actualPct = Math.min(100, (item.actual / maxVal) * 100);
          const plannedPct = Math.min(100, (item.planned / maxVal) * 100);
          const barColor =
            item.status === 'Bütçe Aşımı'
              ? 'bg-red-600'
              : item.status === 'Dikkat (%80+)'
              ? 'bg-amber-500'
              : 'bg-blue-700';

          const statusTextColor =
            item.status === 'Bütçe Aşımı'
              ? 'text-red-700'
              : item.status === 'Dikkat (%80+)'
              ? 'text-amber-700'
              : 'text-emerald-700';

          return (
            <div key={item.category} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-800 truncate">{item.category}</span>
                <div className="flex items-center gap-2 shrink-0 tabular-nums font-mono">
                  <span className="text-slate-900 font-semibold">{formatTRY(item.actual)}</span>
                  <span className="text-slate-400">/</span>
                  <span className="text-slate-500">{formatTRY(item.planned)}</span>
                  <span className={`font-sans font-semibold ${statusTextColor}`}>
                    {formatPct(item.usageRate, 0)}
                  </span>
                </div>
              </div>
              <div className="relative h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 border-r-2 border-slate-500/70 z-10"
                  style={{ left: `${plannedPct}%` }}
                  title={`Planlanan Limit: ${formatTRY(item.planned)}`}
                />
                <div
                  className={`h-full rounded-sm transition-all duration-200 ${barColor}`}
                  style={{ width: `${actualPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CostCompositionProps {
  data: MonthlySummary[];
}

export function CostCompositionChart({ data }: CostCompositionProps) {
  const totalNet = data.reduce((a, b) => a + b.netBeforeVat, 0);
  const totalVat = data.reduce((a, b) => a + b.vatTotal, 0);
  const totalSaved = data.reduce((a, b) => a + b.discountSaved, 0);
  const grossPlusVat = Math.max(1, totalNet + totalVat);

  const netShare = (totalNet / grossPlusVat) * 100;
  const vatShare = (totalVat / grossPlusVat) * 100;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">
          KDV Yükü ve İskonto Tasarrufu Dağılımı
        </h3>
        <p className="text-xs text-slate-500">
          Satın alma faturalarındaki net matrah, KDV tutarı ve tedarikçi iskonto etkisi
        </p>
      </div>

      <div className="h-3.5 w-full bg-slate-100 rounded-sm overflow-hidden flex">
        <div
          className="bg-slate-800 h-full"
          style={{ width: `${netShare}%` }}
          title={`Net Matrah: ${formatTRY(totalNet)}`}
        />
        <div
          className="bg-blue-600 h-full"
          style={{ width: `${vatShare}%` }}
          title={`KDV Toplamı: ${formatTRY(totalVat)}`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div className="border border-slate-200 rounded-md px-3 py-2 bg-slate-50/70">
          <div className="text-xs text-slate-500">İskontolu Net Matrah</div>
          <div className="text-sm font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
            {formatTRY(totalNet)}
          </div>
        </div>
        <div className="border border-slate-200 rounded-md px-3 py-2 bg-slate-50/70">
          <div className="text-xs text-slate-500">Ödenen KDV Toplamı</div>
          <div className="text-sm font-semibold font-mono text-blue-800 tabular-nums mt-0.5">
            {formatTRY(totalVat)}
          </div>
        </div>
        <div className="border border-slate-200 rounded-md px-3 py-2 bg-emerald-50/60">
          <div className="text-xs text-emerald-800">İskonto Tasarrufu</div>
          <div className="text-sm font-semibold font-mono text-emerald-800 tabular-nums mt-0.5">
            {formatTRY(totalSaved)}
          </div>
        </div>
      </div>
    </div>
  );
}
