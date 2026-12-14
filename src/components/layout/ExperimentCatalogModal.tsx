import React, { useState } from 'react';
import { X, FlaskConical, Check } from 'lucide-react';
import { ExperimentDefinition } from '../../experiments/types';
import { toPersianDigits } from '../../utils/format';

interface ExperimentCatalogModalProps {
  isOpen: boolean;
  experiments: ExperimentDefinition[];
  activeExpId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<ExperimentDefinition['category'], { label: string; color: string; bar: string }> = {
  DC: { label: 'مدارهای جریان مستقیم (DC)', color: 'text-amber-600 dark:text-amber-300', bar: '#f59e0b' },
  AC: { label: 'جریان متناوب و تشدید (AC)', color: 'text-sky-600 dark:text-sky-300', bar: '#38bdf8' },
  Transient: { label: 'پاسخ گذرای زمانی', color: 'text-emerald-600 dark:text-emerald-300', bar: '#34d399' },
  Magnetism: { label: 'مغناطیس و القای فارادی', color: 'text-teal-600 dark:text-teal-300', bar: '#2dd4bf' },
};

const MATERIALS_TAG: Record<string, string> = {
  'exp-01': 'رسانایی فلزات و ساختار مقاومت لایه‌ای',
  'exp-02': 'قانون ماتیسن و تنگستن غیرخطی',
  'exp-03': 'گرمایش ژولی و پایداری گره‌ها',
  'exp-04': 'آلیاژ منگنین در برابر مس (ضریب دمایی α)',
  'exp-05': 'شانت متالورژیکی و مقاومت تماسی',
  'exp-06': 'دی‌الکتریک فیلمی کم‌تلفات',
  'exp-07': 'اکسید آلومینیوم آندایزشده (Al₂O₃)',
  'exp-08': 'هسته فریت / فولاد سیلیکونی و ضریب Q',
  'exp-09': 'مواد فرومغناطیس نرم و جریان گردابی',
};

type CatFilter = 'all' | ExperimentDefinition['category'];

export const ExperimentCatalogModal: React.FC<ExperimentCatalogModalProps> = ({
  isOpen, experiments, activeExpId, onSelect, onClose,
}) => {
  const [filter, setFilter] = useState<CatFilter>('all');
  if (!isOpen) return null;
  const visible = filter === 'all' ? experiments : experiments.filter((e) => e.category === filter);
  const filters: { id: CatFilter; label: string }[] = [
    { id: 'all', label: 'همه آزمایش‌ها' },
    { id: 'DC', label: 'DC' },
    { id: 'AC', label: 'AC' },
    { id: 'Transient', label: 'گذرا' },
    { id: 'Magnetism', label: 'مغناطیس' },
  ];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px] flex items-center justify-center p-4 fade-in"
      onClick={onClose}
    >
      <div
        className="studio-panel modal-pop w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--ink-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-teal-500/15 border border-teal-500/35 flex items-center justify-center">
              <FlaskConical className="w-4.5 h-4.5 text-[var(--accent-primary)]" />
            </div>
            <div>
              <h2 className="text-sm font-black">فهرست آزمایش‌های فیزیک ۲ (مهندسی مواد و متالورژی)</h2>
              <p className="text-[11px] text-[var(--fg-muted)]">
                آزمایش مورد نظر را انتخاب کنید تا میز کار، تجهیزات و تحلیل مواد متناسب بارگذاری شود.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="بستن کاتالوگ" className="studio-btn p-1.5 bg-[var(--bg-muted)]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 flex flex-wrap items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`studio-btn px-2.5 py-1 text-[11px] font-bold ${
                filter === f.id
                  ? 'bg-teal-600 text-white border-teal-700'
                  : 'bg-[var(--bg-muted)]/60 text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="ms-auto text-[10px] font-bold text-[var(--fg-muted)]">
            {toPersianDigits(visible.length)} آزمایش
          </span>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visible.map((exp) => {
            const active = exp.id === activeExpId;
            const cat = CATEGORY_LABELS[exp.category];
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => { onSelect(exp.id); onClose(); }}
                className={`relative text-start p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 overflow-hidden hover:-translate-y-0.5 ${
                  active
                    ? 'bg-teal-500/10 border-teal-500 shadow-md'
                    : 'bg-[var(--bg-muted)]/45 border-[var(--ink-border)] hover:border-[var(--ink-strong)] hover:bg-[var(--bg-surface)] hover:shadow-md'
                }`}
              >
                <span className="absolute top-0 inset-x-0 h-0.5" style={{ background: cat.bar, opacity: active ? 1 : 0.55 }} />
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold ${cat.color}`}>{cat.label}</span>
                    <span className={`w-6 h-6 rounded-md border flex items-center justify-center text-xs font-extrabold ${
                      active ? 'bg-teal-500/20 border-teal-500/50' : 'bg-[var(--bg-surface)] border-[var(--ink-border)]'
                    }`}>
                      {active ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : toPersianDigits(exp.number)}
                    </span>
                  </div>
                  <h3 className="text-xs font-extrabold leading-snug text-[var(--fg-primary)]">{exp.shortTitle}</h3>
                  <p className="text-[11px] text-[var(--fg-muted)] line-clamp-2 leading-relaxed">{exp.goal}</p>
                </div>
                <div className="pt-2 border-t border-[var(--ink-border)]/70 flex items-center gap-1.5 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" style={{ boxShadow: '0 0 6px rgba(45,212,191,0.7)' }} />
                  <span className="truncate">{MATERIALS_TAG[exp.id]}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
