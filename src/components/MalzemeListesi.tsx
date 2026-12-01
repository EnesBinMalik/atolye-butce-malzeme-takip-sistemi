import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { CATEGORIES } from '../data/initialData';
import {
  ActiveCellInfo,
  EvaluatedMaterial,
  MaterialCategory,
  MaterialItem,
  StockStatus,
} from '../types/workbook';
import { buildCellInfo, formatNum, formatPct, formatTRY } from '../utils/calcEngine';

interface MalzemeListesiProps {
  materials: EvaluatedMaterial[];
  onAddMaterial: (item: Omit<MaterialItem, 'id'>) => void;
  onUpdateMaterial: (id: string, patch: Partial<MaterialItem>) => void;
  onDeleteMaterial: (id: string) => void;
  onSelectCell: (info: ActiveCellInfo) => void;
  selectedCellRef: string | null;
}

export function MalzemeListesi({
  materials,
  onAddMaterial,
  onUpdateMaterial,
  onDeleteMaterial,
  onSelectCell,
  selectedCellRef,
}: MalzemeListesiProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<MaterialCategory>('Otomasyon & Elektronik');
  const [newUnit, setNewUnit] = useState('Adet');
  const [newPrice, setNewPrice] = useState('250');
  const [newVat, setNewVat] = useState('0.20');
  const [newInitial, setNewInitial] = useState('5');
  const [newCritical, setNewCritical] = useState('3');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return materials.filter((m) => {
      if (catFilter !== 'ALL' && m.category !== catFilter) return false;
      if (statusFilter !== 'ALL' && m.stockStatus !== statusFilter) return false;
      if (q) {
        return (
          m.code.toLocaleLowerCase('tr-TR').includes(q) ||
          m.name.toLocaleLowerCase('tr-TR').includes(q)
        );
      }
      return true;
    });
  }, [materials, search, catFilter, statusFilter]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, m) => ({
        stockVal: acc.stockVal + m.stockValueExclVat,
        totalSpend: acc.totalSpend + m.totalSpendInclVat,
        purchased: acc.purchased + m.purchasedQty,
        consumed: acc.consumed + m.consumedQty,
      }),
      { stockVal: 0, totalSpend: 0, purchased: 0, consumed: 0 }
    );
  }, [filtered]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCode.trim().toUpperCase();
    if (!cleanCode || !newName.trim()) {
      setFormError('Malzeme kodu ve malzeme adı zorunludur.');
      return;
    }
    if (materials.some((m) => m.code.toUpperCase() === cleanCode)) {
      setFormError('Bu malzeme kodu zaten katalogda mevcut.');
      return;
    }
    const price = Number(newPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Birim fiyat sıfırdan büyük olmalıdır.');
      return;
    }
    onAddMaterial({
      code: cleanCode,
      name: newName.trim(),
      category: newCat,
      unit: newUnit.trim() || 'Adet',
      unitPriceExclVat: price,
      vatRate: Number(newVat),
      initialStock: Math.max(0, Number(newInitial) || 0),
      criticalThreshold: Math.max(0, Number(newCritical) || 0),
    });
    setNewCode('');
    setNewName('');
    setFormError('');
    setShowAddForm(false);
  };

  const selectCell = (col: string, rowNumber: number, val: string, raw?: string) => {
    onSelectCell(buildCellInfo('Malzeme_Listesi', col, rowNumber, val, raw));
  };

  const statusCellStyle = (status: StockStatus) => {
    if (status === 'Kritik Stok') {
      return 'bg-red-50 text-red-800 font-semibold';
    }
    if (status === 'Sınırda') {
      return 'bg-amber-50 text-amber-800 font-semibold';
    }
    return 'bg-emerald-50 text-emerald-800 font-medium';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kod veya malzeme ara..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
            aria-label="Stok Durumu Filtresi"
          >
            <option value="ALL">Tüm Stok Durumları</option>
            <option value="Kritik Stok">Kritik Stok</option>
            <option value="Sınırda">Sınırda</option>
            <option value="Yeterli">Yeterli</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAddForm ? 'Formu Kapat' : 'Yeni Malzeme Ekle'}
        </button>
      </div>

      {/* Add Material Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Kataloğa Yeni Malzeme Tanımla
            </h3>
            {formError && <span className="text-xs font-medium text-red-700">{formError}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Malzeme Kodu (SKU)
              </label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="Örn: OTM-PLC-1200"
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Malzeme Adı
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Örn: 24V Dijital Giriş Modülü"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kategori
              </label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as MaterialCategory)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Birim
              </label>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Birim Fiyat (KDV Hariç ₺)
              </label>
              <input
                type="number"
                step="0.01"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                KDV Oranı
              </label>
              <select
                value={newVat}
                onChange={(e) => setNewVat(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                <option value="0.20">%20</option>
                <option value="0.10">%10</option>
                <option value="0.01">%1</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Başlangıç
                </label>
                <input
                  type="number"
                  value={newInitial}
                  onChange={(e) => setNewInitial(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kritik Eşik
                </label>
                <input
                  type="number"
                  value={newCritical}
                  onChange={(e) => setNewCritical(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              Malzemeyi Kaydet
            </button>
          </div>
        </form>
      )}

      {/* Calc Spreadsheet Grid */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto calc-grid-scroll">
          <table className="w-full text-xs border-collapse min-w-[1120px]">
            <thead>
              {/* Calc Column Letters */}
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-mono text-slate-500">
                <th className="w-9 py-1 text-center border-r border-slate-200 bg-slate-200/70">#</th>
                {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'].map((col) => (
                  <th
                    key={col}
                    className="py-1 px-2 text-center font-medium border-r border-slate-200 last:border-r-0"
                  >
                    {col}
                  </th>
                ))}
                <th className="w-9 py-1 text-center" aria-label="İşlem" />
              </tr>

              {/* Row 1 Headers */}
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <td className="py-2 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  1
                </td>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">Kod</th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">Malzeme Adı</th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200">Kategori</th>
                <th className="py-2 px-2 text-left font-semibold border-r border-slate-200">Birim</th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200">Birim Fiyat</th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200">KDV</th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  KDV Dahil
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200">Başlangıç</th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Alınan
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Sarf
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Mevcut
                </th>
                <th className="py-2 px-2 text-right font-semibold border-r border-slate-200">Kritik Eşik</th>
                <th className="py-2 px-2.5 text-left font-semibold border-r border-slate-200 bg-blue-50/40">
                  Stok Durumu
                </th>
                <th className="py-2 px-2.5 text-right font-semibold border-r border-slate-200 bg-blue-50/40">
                  Toplam Harcama
                </th>
                <th className="py-2 px-1" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={16} className="py-8 text-center text-slate-500">
                    Filtrelere uygun malzeme bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const r = m.rowNumber;
                  const cellActive = (col: string) =>
                    selectedCellRef === `${col}${r}` ? 'ring-2 ring-inset ring-blue-600' : '';

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-1.5 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-50">
                        {r}
                      </td>
                      <td
                        onClick={() => selectCell('A', r, m.code, m.code)}
                        className={`py-1.5 px-2.5 font-mono font-medium text-slate-800 border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('A')}`}
                      >
                        {m.code}
                      </td>
                      <td
                        onClick={() => selectCell('B', r, m.name, m.name)}
                        className={`py-1.5 px-2.5 text-slate-900 border-r border-slate-200 cursor-pointer min-w-[200px] ${cellActive('B')}`}
                      >
                        {m.name}
                      </td>
                      <td
                        onClick={() => selectCell('C', r, m.category, m.category)}
                        className={`py-1.5 px-2.5 text-slate-600 border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('C')}`}
                      >
                        {m.category}
                      </td>
                      <td
                        onClick={() => selectCell('D', r, m.unit, m.unit)}
                        className={`py-1.5 px-2 text-slate-600 border-r border-slate-200 cursor-pointer whitespace-nowrap ${cellActive('D')}`}
                      >
                        {m.unit}
                      </td>
                      <td
                        onClick={() =>
                          selectCell('E', r, formatTRY(m.unitPriceExclVat), String(m.unitPriceExclVat))
                        }
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('E')}`}
                      >
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={m.unitPriceExclVat}
                          onChange={(e) =>
                            onUpdateMaterial(m.id, {
                              unitPriceExclVat: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          aria-label={`${m.code} birim fiyat`}
                          className="w-20 text-right font-mono tabular-nums px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </td>
                      <td
                        onClick={() =>
                          selectCell('F', r, formatPct(m.vatRate, 0), String(m.vatRate))
                        }
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('F')}`}
                      >
                        <select
                          value={m.vatRate}
                          onChange={(e) =>
                            onUpdateMaterial(m.id, { vatRate: Number(e.target.value) })
                          }
                          aria-label={`${m.code} KDV oranı`}
                          className="font-mono tabular-nums text-right bg-transparent hover:bg-slate-100 rounded px-1 py-0.5 focus:outline-none"
                        >
                          <option value={0.2}>%20</option>
                          <option value={0.1}>%10</option>
                          <option value={0.01}>%1</option>
                        </select>
                      </td>
                      <td
                        onClick={() => selectCell('G', r, formatTRY(m.unitPriceInclVat))}
                        className={`py-1.5 px-2.5 text-right font-mono tabular-nums text-slate-800 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('G')}`}
                      >
                        {formatTRY(m.unitPriceInclVat)}
                      </td>
                      <td
                        onClick={() =>
                          selectCell('H', r, String(m.initialStock), String(m.initialStock))
                        }
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('H')}`}
                      >
                        <input
                          type="number"
                          min={0}
                          value={m.initialStock}
                          onChange={(e) =>
                            onUpdateMaterial(m.id, {
                              initialStock: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          aria-label={`${m.code} başlangıç stok`}
                          className="w-14 text-right font-mono tabular-nums px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </td>
                      <td
                        onClick={() => selectCell('I', r, formatNum(m.purchasedQty))}
                        className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-700 border-r border-slate-200 bg-blue-50/20 cursor-pointer ${cellActive('I')}`}
                      >
                        {formatNum(m.purchasedQty)}
                      </td>
                      <td
                        onClick={() => selectCell('J', r, formatNum(m.consumedQty))}
                        className={`py-1.5 px-2 text-right font-mono tabular-nums text-slate-700 border-r border-slate-200 bg-blue-50/20 cursor-pointer ${cellActive('J')}`}
                      >
                        {formatNum(m.consumedQty)}
                      </td>
                      <td
                        onClick={() => selectCell('K', r, formatNum(m.currentStock))}
                        className={`py-1.5 px-2 text-right font-mono font-semibold tabular-nums border-r border-slate-200 bg-blue-50/20 cursor-pointer ${
                          m.currentStock <= m.criticalThreshold
                            ? 'text-red-700'
                            : 'text-slate-900'
                        } ${cellActive('K')}`}
                      >
                        {formatNum(m.currentStock)}
                      </td>
                      <td
                        onClick={() =>
                          selectCell('L', r, String(m.criticalThreshold), String(m.criticalThreshold))
                        }
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellActive('L')}`}
                      >
                        <input
                          type="number"
                          min={0}
                          value={m.criticalThreshold}
                          onChange={(e) =>
                            onUpdateMaterial(m.id, {
                              criticalThreshold: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          aria-label={`${m.code} kritik eşik`}
                          className="w-14 text-right font-mono tabular-nums px-1.5 py-0.5 rounded bg-transparent hover:bg-slate-100 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </td>
                      <td
                        onClick={() => selectCell('M', r, m.stockStatus)}
                        className={`py-1.5 px-2.5 border-r border-slate-200 cursor-pointer whitespace-nowrap ${statusCellStyle(
                          m.stockStatus
                        )} ${cellActive('M')}`}
                      >
                        {m.stockStatus}
                      </td>
                      <td
                        onClick={() => selectCell('N', r, formatTRY(m.totalSpendInclVat))}
                        className={`py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 border-r border-slate-200 bg-blue-50/20 cursor-pointer whitespace-nowrap ${cellActive('N')}`}
                      >
                        {formatTRY(m.totalSpendInclVat)}
                      </td>
                      <td className="py-1 px-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteMaterial(m.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                          title="Malzemeyi sil"
                          aria-label={`${m.code} sil`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Summary Row */}
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-300 font-semibold text-slate-900">
                <td className="py-2 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200 bg-slate-100">
                  Σ
                </td>
                <td colSpan={7} className="py-2 px-2.5 border-r border-slate-200">
                  Toplam ({filtered.length} kalem) · Mevcut Stok Değeri (KDV Hariç):{' '}
                  <span className="font-mono tabular-nums">{formatTRY(totals.stockVal)}</span>
                </td>
                <td className="py-2 px-2 border-r border-slate-200" />
                <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-200">
                  {formatNum(totals.purchased)}
                </td>
                <td className="py-2 px-2 text-right font-mono tabular-nums border-r border-slate-200">
                  {formatNum(totals.consumed)}
                </td>
                <td colSpan={3} className="py-2 px-2 border-r border-slate-200" />
                <td className="py-2 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 whitespace-nowrap">
                  {formatTRY(totals.totalSpend)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
