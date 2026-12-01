import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  Menu,
  Package,
  RotateCcw,
  Table2,
  X,
} from 'lucide-react';
import {
  INITIAL_BUDGETS,
  INITIAL_MATERIALS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import {
  ActiveCellInfo,
  FormulaLang,
  MaterialItem,
  MonthlyBudgetItem,
  SheetId,
  TransactionItem,
} from './types/workbook';
import { buildCellInfo, evaluateWorkbook, formatTRY } from './utils/calcEngine';
import { FormulaBar } from './components/FormulaBar';
import { OzetPanel } from './components/OzetPanel';
import { MalzemeListesi } from './components/MalzemeListesi';
import { SatinAlmaHareketleri } from './components/SatinAlmaHareketleri';
import { AylikButceKarsilastirma } from './components/AylikButceKarsilastirma';
import { CalcMimarisi } from './components/CalcMimarisi';

const STORAGE_KEY = 'enes_ozturk_calc_workbook_v1';

const SHEETS: {
  id: SheetId;
  label: string;
  shortDesc: string;
  icon: typeof BarChart3;
}[] = [
  {
    id: 'Ozet_Panel',
    label: 'Ozet_Panel',
    shortDesc: 'KPI, Grafikler ve Simülatör',
    icon: BarChart3,
  },
  {
    id: 'Malzeme_Listesi',
    label: 'Malzeme_Listesi',
    shortDesc: 'Katalog, KDV ve Stok Takibi',
    icon: Package,
  },
  {
    id: 'Satin_Alma_Hareketleri',
    label: 'Satin_Alma_Hareketleri',
    shortDesc: 'DÜŞEYARA ve İskonto Defteri',
    icon: ClipboardList,
  },
  {
    id: 'Aylik_Butce_Karsilastirma',
    label: 'Aylik_Butce_Karsilastirma',
    shortDesc: 'Limit, Sapma ve Uyarılar',
    icon: Table2,
  },
  {
    id: 'Calc_Mimarisi',
    label: 'Calc_Mimarisi',
    shortDesc: 'Formül ve Kural Rehberi',
    icon: BookOpen,
  },
];

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed.materials) &&
      Array.isArray(parsed.transactions) &&
      Array.isArray(parsed.budgets)
    ) {
      return parsed as {
        materials: MaterialItem[];
        transactions: TransactionItem[];
        budgets: MonthlyBudgetItem[];
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [materials, setMaterials] = useState<MaterialItem[]>(
    () => saved?.materials ?? INITIAL_MATERIALS
  );
  const [transactions, setTransactions] = useState<TransactionItem[]>(
    () => saved?.transactions ?? INITIAL_TRANSACTIONS
  );
  const [budgets, setBudgets] = useState<MonthlyBudgetItem[]>(
    () => saved?.budgets ?? INITIAL_BUDGETS
  );

  const [activeSheet, setActiveSheet] = useState<SheetId>('Ozet_Panel');
  const [formulaLang, setFormulaLang] = useState<FormulaLang>('EN');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const workbook = useMemo(
    () => evaluateWorkbook(materials, transactions, budgets),
    [materials, transactions, budgets]
  );

  const [activeCell, setActiveCell] = useState<ActiveCellInfo | null>(() =>
    buildCellInfo(
      'Ozet_Panel',
      'D',
      2,
      formatTRY(evaluateWorkbook(INITIAL_MATERIALS, INITIAL_TRANSACTIONS, INITIAL_BUDGETS).totals.actualSpend),
      '=SUM($Satin_Alma_Hareketleri.$N$2:$N$100)'
    )
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ materials, transactions, budgets })
      );
    } catch {
      // Ignore quota errors
    }
  }, [materials, transactions, budgets]);

  const handleReset = () => {
    setMaterials(INITIAL_MATERIALS);
    setTransactions(INITIAL_TRANSACTIONS);
    setBudgets(INITIAL_BUDGETS);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleAddMaterial = (item: Omit<MaterialItem, 'id'>) => {
    setMaterials((prev) => [...prev, { ...item, id: `m_${Date.now()}` }]);
  };

  const handleUpdateMaterial = (id: string, patch: Partial<MaterialItem>) => {
    setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleDeleteMaterial = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddTransaction = (item: Omit<TransactionItem, 'id' | 'txId'>) => {
    setTransactions((prev) => {
      const nextNum = prev.length + 1;
      const txId = `H-${String(nextNum).padStart(3, '0')}`;
      return [...prev, { ...item, id: `t_${Date.now()}`, txId }];
    });
  };

  const handleUpdateTransaction = (id: string, patch: Partial<TransactionItem>) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateBudgetLimit = (id: string, plannedLimit: number) => {
    setBudgets((prev) =>
      prev.map((b) => (b.id === id ? { ...b, plannedLimit } : b))
    );
  };

  const navigateSheet = (sheet: SheetId) => {
    setActiveSheet(sheet);
    setMobileMenuOpen(false);
  };

  const activeSheetMeta = SHEETS.find((s) => s.id === activeSheet)!;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="text-sm font-bold tracking-tight text-slate-900 font-display">
            Atölye Bütçe Sistemi
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Enes Öztürk · OpenOffice Calc
          </div>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1" aria-label="Çalışma Sayfaları">
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
            Çalışma Kitabı Sayfaları
          </div>
          {SHEETS.map((sheet) => {
            const Icon = sheet.icon;
            const isActive = activeSheet === sheet.id;
            return (
              <button
                key={sheet.id}
                type="button"
                onClick={() => navigateSheet(sheet.id)}
                className={`w-full text-left px-3 py-2 rounded-md flex items-start gap-2.5 transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-900'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isActive ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold truncate">{sheet.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{sheet.shortDesc}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Live Workbook Summary in Sidebar */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex flex-col gap-2.5 text-xs">
          <div className="font-semibold text-slate-800">Anlık Kitap Özeti</div>
          <div className="flex items-center justify-between tabular-nums">
            <span className="text-slate-500">Toplam Harcama</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatTRY(workbook.totals.actualSpend)}
            </span>
          </div>
          <div className="flex items-center justify-between tabular-nums">
            <span className="text-slate-500">Bütçe Aşımı</span>
            <span
              className={`font-mono font-semibold ${
                workbook.totals.overBudgetRowCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {workbook.totals.overBudgetRowCount} Kalem
            </span>
          </div>
          <div className="flex items-center justify-between tabular-nums">
            <span className="text-slate-500">Kritik Stok</span>
            <span
              className={`font-mono font-semibold ${
                workbook.totals.criticalStockCount > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {workbook.totals.criticalStockCount} Malzeme
            </span>
          </div>
          {workbook.totals.errorTxCount > 0 && (
            <div className="flex items-center justify-between tabular-nums">
              <span className="text-red-700 font-medium">Formül Hatası</span>
              <span className="font-mono font-semibold text-red-700">
                {workbook.totals.errorTxCount} Satır
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900">Atölye Bütçe Sistemi</div>
                <div className="text-xs text-slate-500">Enes Öztürk · OpenOffice Calc</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
                aria-label="Menüyü kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="p-3 flex flex-col gap-1">
              {SHEETS.map((sheet) => {
                const Icon = sheet.icon;
                const isActive = activeSheet === sheet.id;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    onClick={() => navigateSheet(sheet.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-md flex items-center gap-2.5 ${
                      isActive ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="font-mono text-xs font-semibold">{sheet.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract (Breadcrumb left, 1 primary action right) */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md"
              aria-label="Sayfa menüsünü aç"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                Atölye Operasyon Bütçesi
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-mono font-semibold text-slate-900 truncate">
                {activeSheetMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
              title="Tüm tabloyu başlangıç verilerine döndür"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Verileri Sıfırla</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 flex flex-col gap-4 max-w-[1440px] w-full mx-auto">
          {activeSheet !== 'Calc_Mimarisi' && (
            <FormulaBar
              activeCell={activeCell}
              formulaLang={formulaLang}
              onToggleLang={setFormulaLang}
            />
          )}

          {activeSheet === 'Ozet_Panel' && (
            <OzetPanel
              workbook={workbook}
              rawMaterials={materials}
              rawTransactions={transactions}
              rawBudgets={budgets}
              onSelectCell={setActiveCell}
              onNavigateSheet={navigateSheet}
            />
          )}

          {activeSheet === 'Malzeme_Listesi' && (
            <MalzemeListesi
              materials={workbook.materials}
              onAddMaterial={handleAddMaterial}
              onUpdateMaterial={handleUpdateMaterial}
              onDeleteMaterial={handleDeleteMaterial}
              onSelectCell={setActiveCell}
              selectedCellRef={
                activeCell?.sheet === 'Malzeme_Listesi' ? activeCell.cellRef : null
              }
            />
          )}

          {activeSheet === 'Satin_Alma_Hareketleri' && (
            <SatinAlmaHareketleri
              transactions={workbook.transactions}
              materials={workbook.materials}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onSelectCell={setActiveCell}
              selectedCellRef={
                activeCell?.sheet === 'Satin_Alma_Hareketleri' ? activeCell.cellRef : null
              }
            />
          )}

          {activeSheet === 'Aylik_Butce_Karsilastirma' && (
            <AylikButceKarsilastirma
              budgets={workbook.budgets}
              onUpdateLimit={handleUpdateBudgetLimit}
              onSelectCell={setActiveCell}
              selectedCellRef={
                activeCell?.sheet === 'Aylik_Butce_Karsilastirma' ? activeCell.cellRef : null
              }
            />
          )}

          {activeSheet === 'Calc_Mimarisi' && (
            <CalcMimarisi
              formulaLang={formulaLang}
              onToggleLang={setFormulaLang}
              onNavigateSheet={navigateSheet}
            />
          )}
        </main>

        {/* Bottom OpenOffice Calc Sheet Tabs Strip */}
        <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 py-2 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label="Sayfa Sekmeleri">
            {SHEETS.map((sheet) => {
              const isActive = activeSheet === sheet.id;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => navigateSheet(sheet.id)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {sheet.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-400 whitespace-nowrap shrink-0 hidden md:block">
            Enes Öztürk · Atölye Malzeme ve Operasyon Bütçesi Takip Sistemi
          </div>
        </footer>
      </div>
    </div>
  );
}
