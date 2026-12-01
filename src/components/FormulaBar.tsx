import { useState } from 'react';
import { Check, Copy, FunctionSquare } from 'lucide-react';
import { ActiveCellInfo, FormulaLang } from '../types/workbook';

interface FormulaBarProps {
  activeCell: ActiveCellInfo | null;
  formulaLang: FormulaLang;
  onToggleLang: (lang: FormulaLang) => void;
}

export function FormulaBar({ activeCell, formulaLang, onToggleLang }: FormulaBarProps) {
  const [copied, setCopied] = useState(false);

  const displayedFormula = activeCell
    ? formulaLang === 'EN'
      ? activeCell.formulaEN
      : activeCell.formulaTR
    : 'Hücre formülünü incelemek için tablodan bir hücreye tıklayın';

  const handleCopy = () => {
    if (!activeCell) return;
    const textToCopy = formulaLang === 'EN' ? activeCell.formulaEN : activeCell.formulaTR;
    navigator.clipboard?.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded font-mono text-xs font-semibold text-slate-800 shrink-0 tabular-nums">
            <FunctionSquare className="w-3.5 h-3.5 text-blue-700 shrink-0" />
            <span>
              {activeCell ? `${activeCell.sheet}.${activeCell.cellRef}` : 'Ozet_Panel.B2'}
            </span>
          </div>

          <div className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded px-3 py-1 font-mono text-xs text-slate-800 overflow-x-auto whitespace-nowrap">
            {displayedFormula}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
            role="group"
            aria-label="Formül Dili"
          >
            <button
              type="button"
              onClick={() => onToggleLang('EN')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                formulaLang === 'EN'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Calc EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('TR')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                formulaLang === 'TR'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Calc TR
            </button>
          </div>

          {activeCell && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              title="Formülü panoya kopyala"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Kopyala</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {activeCell && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-100 pt-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-slate-700 shrink-0">{activeCell.columnLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{activeCell.description}</span>
          </div>
          <div className="font-mono text-slate-700 tabular-nums shrink-0">
            Sonuç: <span className="font-semibold text-slate-900">{activeCell.valueDisplay}</span>
          </div>
        </div>
      )}
    </div>
  );
}
