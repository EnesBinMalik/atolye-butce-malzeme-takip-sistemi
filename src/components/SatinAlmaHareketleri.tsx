import { useMemo, useState } from 'react';
import { AlertCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { CATEGORIES, PERIODS } from '../data/initialData';
import {
  ActiveCellInfo,
  EvaluatedMaterial,
  EvaluatedTransaction,
  OperationType,
  TransactionItem,
} from '../types/workbook';
import { buildCellInfo, formatPct, formatTRY } from '../utils/calcEngine';

interface SatinAlmaHareketleriProps {
  transactions: EvaluatedTransaction[];
  materials: EvaluatedMaterial[];
  onAddTransaction: (item: Omit<TransactionItem, 'id' | 'txId'>) => void;
  onUpdateTransaction: (id: string, patch: Partial<TransactionItem>) => void;
  onDeleteTransaction: (id: string) => void;
  onSelectCell: (info: ActiveCellInfo) => void;
  selectedCellRef: string | null;
}

export function SatinAlmaHareketleri({
  transactions,
  materials,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onSelectCell,
  selectedCellRef,
}: SatinAlmaHareketleriProps) {
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showAddForm, setShowAddForm] = useState(false);

  const [date, setDate] = useState('2026-12-19');
  const [opType, setOpType] = useState<OperationType>('Satın Alma');
  const [matCode, setMatCode] = useState(materials[0]?.code ?? 'OTM-24V-PSU');
  const [qty, setQty] = useState('2');
  const [discountPct, setDiscountPct] = useState('5');
  const [note, setNote] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return transactions.filter((t) => {
      if (periodFilter !== 'ALL' && t.period !== periodFilter) return false;
      if (catFilter !== 'ALL' && t.category !== catFilter) return false;
      if (typeFilter !== 'ALL' && t.operationType !== typeFilter) return false;
      if (q) {
        return (
          t.txId.toLocaleLowerCase('tr-TR').includes(q) ||
          t.materialCode.toLocaleLowerCase('tr-TR').includes(q) ||
          t.materialName.toLocaleLowerCase('tr-TR').includes(q) ||
          t.supplierOrNote.toLocaleLowerCase('tr-TR').includes(q)
        );
      }
      return true;
    });
  }, [transactions, search, periodFilter, catFilter, typeFilter]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, t) => ({
        subtotal: acc.subtotal + t.subtotalAfterDiscount,
        vat: acc.vat + t.vatAmount,
        total: acc.total + t.totalInclVat,
      }),
      { subtotal: 0, vat: 0, total: 0 }
    );
  }, [filtered]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onAddTransaction({
      date,
      operationType: opType,
      materialCode: matCode.trim().toUpperCase(),
      quantity: Number(qty),
      discountRate: opType === 'Sarf Çıkışı' ? 0 : (Number(discountPct) || 0) / 100,
      supplierOrNote: note.trim() || (opType === 'Satın Alma' ? 'Atölye Tedarik' : 'Proje Sarfı'),
    });
    setNote('');
    setShowAddForm(false);
  };

  const handleInjectErrorDemo = () => {
    onAddTransaction({
      date: '2026-12-20',
      operationType: 'Satın Alma',
      materialCode: 'HATALI-KOD-99',
      quantity: 3,
      discountRate: 0.05,
      supplierOrNote: 'DÜŞEYARA / EYOKSA Hata Yakalama Testi',
    });
  };

  const selectCell = (col: string, rowNumber: number, val: string, raw?: string) => {
    onSelectCell(buildCellInfo('Satin_Alma_Hareketleri', col, rowNumber, val, raw));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ID, kod, malzeme veya tedarikçi ara..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
            aria-label="Dönem Filtresi"
          >
            <option value="ALL">Tüm Aylar</option>
            {PERIODS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
            aria-label="Kategori Filtresi"
          >
            <option value="ALL">Tüm Kategoriler</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
            aria-label="İşlem Türü Filtresi"
          >
            <option value="ALL">Tüm İşlemler</option>
            <option value="Satın Alma">Satın Alma</option>
            <option value="Sarf Çıkışı">Sarf Çıkışı</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleInjectErrorDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            title="Geçersiz malzeme kodu ile #YOK hata kontrolünü test et"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Hata Kontrolünü Test Et
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showAddForm ? 'Formu Kapat' : 'Yeni Hareket Ekle'}
          </button>
        </div>
      </div>

      {/* Add Transaction Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col gap-3"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Yeni Satın Alma veya Sarf Çıkışı Kaydı
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tarih</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">İşlem Türü</label>
              <select
                value={opType}
                onChange={(e) => setOpType(e.target.value as OperationType)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
              >
                <option value="Satın Alma">Satın Alma</option>
                <option value="Sarf Çıkışı">Sarf Çıkışı</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Malzeme Kodu (VLOOKUP Anahtarı)
              </label>
              <select
                value={matCode}
                onChange={(e) => setMatCode(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.code}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Miktar</label>
              <input
                type="number"
                min={1}
                step="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">İskonto (%)</label>
              <input
                type="number"
                min={0}
                max={60}
                step="1"
                disabled={opType === 'Sarf Çıkışı'}
                value={opType === 'Sarf Çıkışı' ? '0' : discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tedarikçi / Açıklama
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Örn: Yıldırım Otomasyon A.Ş. · Pano güç revizyonu"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md"
              />
            </div>

            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Hareketi Kaydet
            </button>
          </div>
        </form>
      )}

      {/* Spreadsheet Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto calc-grid-scroll">
          <table className="w-full text-xs border-collapse min-w-[1260px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-mono text-slate-500">
                <th className="w-9 py-1 text-center border-r border-slate-200 bg-slate-200/70">#</th>
                {['A', 'B', 'C', 'D', 'E', 'F', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'Q'].map((col) => (
                  <th
                    key={col}
                    className="py-1 px-2 text-center font-medium border-r border-slate-200"
                  >
                    {col}
                  </th>
                ))}
                <th className="w-9 py-1 text-center" aria-label="Sil" />
              </tr>

              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <td className="py-2 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  1
                </td>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200">ID</th>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200">Tarih</th>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200">İşlem Türü</th>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200">Malzeme Kodu</th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200 bg-blue-50/40">
                  Malzeme Adı
                </th>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200 bg-blue-50/40">
                  Kategori
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200">Miktar</th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Birim Fiyat
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200">İskonto</th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Ara Toplam
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  KDV %
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  KDV Tutar
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Genel Toplam
                </th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">
                  Tedarikçi / Açıklama
                </th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200 bg-blue-50/40">
                  Hata Kontrolü
                </th>
                <th />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {filtered.map((t) => {
                const r = t.rowNumber;
                const cellActive = (col: string) =>
                  selectedCellRef === `${col}${r}` ? 'ring-2 ring-inset ring-blue-600' : '';

                return (
                  <tr
                    key={t.id}
                    className={`transition-colors ${
                      t.hasError ? 'bg-red-50/40' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-1.5 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-50">
                      {r}
                    </td>
                    <td
                      onClick={() => selectCell('A', r, t.txId, t.txId)}
                      className={`py-1.5 px-2 font-mono text-slate-600 border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('A')}`}
                    >
                      {t.txId}
                    </td>
                    <td
                      onClick={() => selectCell('B', r, t.date, t.date)}
                      className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('B')}`}
                    >
                      <input
                        type="date"
                        value={t.date}
                        onChange={(e) => onUpdateTransaction(t.id, { date: e.target.value })}
                        aria-label={`${t.txId} tarih`}
                        className="font-mono text-xs bg-transparent hover:bg-slate-100 rounded px-1 py-0.5 focus:outline-none"
                      />
                    </td>
                    <td
                      onClick={() => selectCell('C', r, t.operationType, t.operationType)}
                      className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('C')}`}
                    >
                      <select
                        value={t.operationType}
                        onChange={(e) =>
                          onUpdateTransaction(t.id, {
                            operationType: e.target.value as OperationType,
                          })
                        }
                        aria-label={`${t.txId} işlem türü`}
                        className={`text-xs font-medium rounded px-1.5 py-0.5 bg-transparent hover:bg-slate-100 focus:outline-none ${
                          t.operationType === 'Sarf Çıkışı' ? 'text-slate-600' : 'text-blue-800'
                        }`}
                      >
                        <option value="Satın Alma">Satın Alma</option>
                        <option value="Sarf Çıkışı">Sarf Çıkışı</option>
                      </select>
                    </td>
                    <td
                      onClick={() => selectCell('D', r, t.materialCode, t.materialCode)}
                      className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('D')}`}
                    >
                      <input
                        type="text"
                        value={t.materialCode}
                        onChange={(e) =>
                          onUpdateTransaction(t.id, {
                            materialCode: e.target.value.toUpperCase(),
                          })
                        }
                        aria-label={`${t.txId} malzeme kodu`}
                        className={`w-28 font-mono text-xs px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 ${
                          t.hasError ? 'text-red-700 font-semibold' : 'text-slate-800'
                        }`}
                      />
                    </td>
                    <td
                      onClick={() => selectCell('E', r, t.materialName)}
                      className={`py-1.5 px-2.5 border-r border-slate-200 bg-blue-50/20 cursor-pointer min-w-[190px] ${
                        t.hasError ? 'text-red-700 font-medium' : 'text-slate-900'
                      } ${cellActive('E')}`}
                    >
                      {t.materialName}
                    </td>
                    <td
                      onClick={() => selectCell('F', r, t.category)}
                      className={`py-1.5 px-2 text-slate-600 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('F')}`}
                    >
                      {t.category}
                    </td>
                    <td
                      onClick={() => selectCell('H', r, String(t.quantity), String(t.quantity))}
                      className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('H')}`}
                    >
                      <input
                        type="number"
                        step="1"
                        value={t.quantity}
                        onChange={(e) =>
                          onUpdateTransaction(t.id, { quantity: Number(e.target.value) })
                        }
                        aria-label={`${t.txId} miktar`}
                        className="w-14 text-right font-mono tabular-nums px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </td>
                    <td
                      onClick={() => selectCell('I', r, formatTRY(t.unitPriceExclVat))}
                      className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-700 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('I')}`}
                    >
                      {formatTRY(t.unitPriceExclVat)}
                    </td>
                    <td
                      onClick={() =>
                        selectCell('J', r, formatPct(t.discountRate, 0), String(t.discountRate))
                      }
                      className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('J')}`}
                    >
                      <input
                        type="number"
                        min={0}
                        max={60}
                        step="1"
                        disabled={t.operationType === 'Sarf Çıkışı'}
                        value={Math.round(t.discountRate * 100)}
                        onChange={(e) =>
                          onUpdateTransaction(t.id, {
                            discountRate: (Number(e.target.value) || 0) / 100,
                          })
                        }
                        aria-label={`${t.txId} iskonto yüzde`}
                        className="w-12 text-right font-mono tabular-nums px-1 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none disabled:opacity-40"
                      />
                    </td>
                    <td
                      onClick={() => selectCell('K', r, formatTRY(t.subtotalAfterDiscount))}
                      className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-800 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('K')}`}
                    >
                      {formatTRY(t.subtotalAfterDiscount)}
                    </td>
                    <td
                      onClick={() => selectCell('L', r, formatPct(t.vatRate, 0))}
                      className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-600 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('L')}`}
                    >
                      {formatPct(t.vatRate, 0)}
                    </td>
                    <td
                      onClick={() => selectCell('M', r, formatTRY(t.vatAmount))}
                      className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-700 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('M')}`}
                    >
                      {formatTRY(t.vatAmount)}
                    </td>
                    <td
                      onClick={() => selectCell('N', r, formatTRY(t.totalInclVat))}
                      className={`py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('N')}`}
                    >
                      {formatTRY(t.totalInclVat)}
                    </td>
                    <td
                      onClick={() => selectCell('O', r, t.supplierOrNote, t.supplierOrNote)}
                      className={`py-1.5 px-2.5 text-slate-600 border-r border-slate-200 cursor-pointer min-w-[200px] ${cellActive('O')}`}
                    >
                      {t.supplierOrNote}
                    </td>
                    <td
                      onClick={() => selectCell('Q', r, t.errorStatus)}
                      className={`py-1.5 px-2.5 border-r border-slate-200 cursor-pointer whitespace-nowrap font-medium ${
                        t.hasError
                          ? 'bg-red-100 text-red-800'
                          : t.hasWarning
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-800'
                      } ${cellActive('Q')}`}
                    >
                      {t.errorStatus}
                    </td>
                    <td className="py-1 px-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => onDeleteTransaction(t.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        title="Hareketi sil"
                        aria-label={`${t.txId} sil`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
                <td colSpan={9} className="py-2 px-2.5 border-r border-slate-200">
                  Listelenen {filtered.length} hareket toplamı
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.subtotal)}
                </td>
                <td className="py-2 px-2 border-r border-slate-200" />
                <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.vat)}
                </td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.total)}
                </td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
