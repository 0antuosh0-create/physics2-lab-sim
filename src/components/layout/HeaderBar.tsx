import React from 'react';
import {
  BookOpen, Wrench, Sun, Moon, FileSpreadsheet, Atom, PlusCircle,
  ChevronRight, ChevronLeft, LayoutGrid, Zap,
} from 'lucide-react';
import { ExperimentDefinition } from '../../experiments/types';
import { toPersianDigits } from '../../utils/format';

export type LearningMode = 'guided' | 'free';

interface HeaderBarProps {
  experiments: ExperimentDefinition[];
  activeExp: ExperimentDefinition;
  onSelectExp: (id: string) => void;
  onOpenCatalog: () => void;
  mode: LearningMode;
  onChangeMode: (m: LearningMode) => void;
  showCurrentFlow: boolean;
  onToggleCurrentFlow: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  reportRowCount: number;
  onCaptureRow: () => void;
  onOpenReport: () => void;
}

const CATEGORY_CHIP: Record<ExperimentDefinition['category'], { label: string; cls: string }> = {
  DC: { label: 'DC', cls: 'text-amber-600 dark:text-amber-300 border-amber-500/40 bg-amber-500/10' },
  AC: { label: 'AC', cls: 'text-sky-600 dark:text-sky-300 border-sky-500/40 bg-sky-500/10' },
  Transient: { label: 'گذرا', cls: 'text-emerald-600 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10' },
  Magnetism: { label: 'مغناطیس', cls: 'text-teal-600 dark:text-teal-300 border-teal-500/40 bg-teal-500/10' },
};

export const HeaderBar: React.FC<HeaderBarProps> = ({
  experiments, activeExp, onSelectExp, onOpenCatalog, mode, onChangeMode,
  showCurrentFlow, onToggleCurrentFlow, theme, onToggleTheme,
  reportRowCount, onCaptureRow, onOpenReport,
}) => {
  const activeIdx = experiments.findIndex((e) => e.id === activeExp.id);
  const prevExp = activeIdx > 0 ? experiments[activeIdx - 1] : null;
  const nextExp = activeIdx < experiments.length - 1 ? experiments[activeIdx + 1] : null;
  const cat = CATEGORY_CHIP[activeExp.category];

  return (
    <header className="no-print chrome-shell px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 max-w-full">
      {/* Brand + experiment channel switcher */}
      <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0 border border-teal-400/40"
            style={{
              background: 'linear-gradient(135deg, #0f766e 0%, #14b8a6 60%, #e08a3c 130%)',
              boxShadow: '0 0 14px rgba(45,212,191,0.35), inset 0 1px 0 rgba(255,255,255,0.25)',
            }}
          >
            <Atom className="w-4.5 h-4.5" />
          </div>
          <div className="hidden lg:flex flex-col leading-tight">
            <span className="text-xs font-black tracking-tight">آزمایشگاه مجازی فیزیک ۲</span>
            <span className="text-[9px] text-[var(--fg-muted)] font-bold">الکتریسیته · مغناطیس · مواد</span>
          </div>
        </div>
        <div className="h-5 w-px bg-[var(--ink-border)] hidden lg:block" />
        <div className="flex items-center gap-1 min-w-0 flex-1 sm:flex-initial">
          <button
            type="button"
            disabled={!prevExp}
            onClick={() => prevExp && onSelectExp(prevExp.id)}
            aria-label="آزمایش قبلی"
            title="آزمایش قبلی"
            className="studio-btn p-1.5 bg-[var(--bg-surface)] text-[var(--fg-primary)] shrink-0"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenCatalog}
            aria-label="باز کردن فهرست آزمایش‌ها"
            className="studio-btn px-2 py-1 bg-[var(--bg-surface)] text-[var(--fg-primary)] text-xs font-bold flex items-center gap-1.5 min-w-0 sm:min-w-[240px] justify-between flex-1 sm:flex-initial"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <span className="fa-nums shrink-0 w-5 h-5 rounded-md bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-[var(--accent-primary)] text-[11px] font-black leading-none flex items-center justify-center">
                {toPersianDigits(activeExp.number)}
              </span>
              <span className="truncate">{activeExp.shortTitle}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              <span className={`hidden md:inline-block px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${cat.cls}`}>
                {cat.label}
              </span>
              <LayoutGrid className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            </span>
          </button>
          <button
            type="button"
            disabled={!nextExp}
            onClick={() => nextExp && onSelectExp(nextExp.id)}
            aria-label="آزمایش بعدی"
            title="آزمایش بعدی"
            className="studio-btn p-1.5 bg-[var(--bg-surface)] text-[var(--fg-primary)] shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Learning mode segmented control */}
      <div className="flex items-center rounded-lg border border-[var(--ink-border)] bg-[var(--bg-muted)] p-0.5">
        <button
          type="button"
          onClick={() => onChangeMode('guided')}
          className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
            mode === 'guided'
              ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          آموزش گام‌به‌گام
        </button>
        <button
          type="button"
          onClick={() => onChangeMode('free')}
          className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
            mode === 'free'
              ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <Wrench className="w-3.5 h-3.5 text-[var(--accent-copper)]" />
          تمرین آزاد
        </button>
      </div>

      {/* Utilities */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCurrentFlow}
          aria-pressed={showCurrentFlow}
          className={`studio-btn px-2 py-1 text-[11px] font-bold flex items-center gap-1 ${
            showCurrentFlow
              ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/45'
              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)]'
          }`}
          title="نمایش جهت و شدت جریان زنده روی سیم‌ها"
        >
          <Zap className={`w-3.5 h-3.5 ${showCurrentFlow ? 'text-[var(--accent-amber)]' : ''}`} />
          جریان زنده
        </button>
        <div className="flex items-center rounded-lg border border-[var(--ink-border)] bg-[var(--bg-surface)] overflow-hidden">
          <button
            type="button"
            onClick={onCaptureRow}
            className="px-2.5 py-1 text-[11px] font-extrabold bg-teal-600 text-white hover:bg-teal-500 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            ثبت قرائت
          </button>
          <div className="w-px h-5 bg-[var(--ink-border)]" />
          <button
            type="button"
            onClick={onOpenReport}
            className="px-2.5 py-1 text-[11px] font-bold text-[var(--fg-primary)] hover:bg-[var(--bg-muted)]/70 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            گزارش ({toPersianDigits(reportRowCount)})
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'تغییر به تم تیره' : 'تغییر به تم روشن'}
          title={theme === 'light' ? 'تم تیره' : 'تم روشن'}
          className="studio-btn p-1.5 bg-[var(--bg-surface)] text-[var(--fg-primary)]"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-[var(--accent-amber)]" />}
        </button>
      </div>
    </header>
  );
};
