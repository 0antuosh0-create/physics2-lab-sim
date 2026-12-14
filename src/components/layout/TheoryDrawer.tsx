import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, Circle, BookText, ListChecks, Palette } from 'lucide-react';
import { ExperimentDefinition } from '../../experiments/types';
import { PlacedComponent } from '../../engine/types';
import { LearningMode } from './HeaderBar';
import { toPersianDigits } from '../../utils/format';
import { get4BandColors } from '../../engine/resistorColorCode';

interface TheoryDrawerProps {
  isOpen: boolean;
  initialTab?: 'steps' | 'theory';
  onClose: () => void;
  experiment: ExperimentDefinition;
  mode: LearningMode;
  completedStepIds: Set<string>;
  currentStepIndex: number;
  components: PlacedComponent[];
}

export const TheoryDrawer: React.FC<TheoryDrawerProps> = ({
  isOpen, initialTab = 'steps', onClose, experiment, mode,
  completedStepIds, currentStepIndex, components,
}) => {
  const [tab, setTab] = useState<'steps' | 'theory'>(initialTab);
  useEffect(() => { if (isOpen) setTab(initialTab); }, [isOpen, initialTab]);
  if (!isOpen) return null;
  const resistors = components.filter((c) => c.kind === 'resistor' && !c.meta?.isUnknown);
  const pct = experiment.guidedSteps.length
    ? Math.round((completedStepIds.size / experiment.guidedSteps.length) * 100)
    : 100;

  return (
    <div className="no-print fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex justify-start fade-in" onClick={onClose}>
      <aside
        className="drawer-in w-full max-w-md h-full bg-[var(--bg-surface)] border-e border-[var(--ink-border)] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[var(--ink-border)] flex items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="fa-nums shrink-0 w-8 h-8 rounded-lg bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/35 text-[var(--accent-primary)] text-sm font-black flex items-center justify-center">
              {toPersianDigits(experiment.number)}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-black leading-tight">{experiment.title}</h2>
              <p className="text-[11px] text-[var(--fg-muted)] leading-snug mt-0.5">{experiment.goal}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="بستن پنل راهنما" className="studio-btn p-1.5 bg-[var(--bg-muted)] shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 border-b border-[var(--ink-border)] bg-[var(--bg-muted)] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('steps')}
            className={`py-1.5 rounded-md text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'steps' ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs' : 'text-[var(--fg-muted)]'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            فهرست مراحل ({toPersianDigits(experiment.guidedSteps.length)})
          </button>
          <button
            type="button"
            onClick={() => setTab('theory')}
            className={`py-1.5 rounded-md text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'theory' ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs' : 'text-[var(--fg-muted)]'
            }`}
          >
            <BookText className="w-4 h-4" />
            تئوری و کد رنگی
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-3">
          {tab === 'steps' ? (
            <>
              <div className="flex items-center gap-2.5 px-1">
                <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--accent-primary), #5eead4)' }}
                  />
                </div>
                <span className="text-[10px] font-extrabold text-[var(--fg-muted)] shrink-0">
                  {toPersianDigits(completedStepIds.size)} از {toPersianDigits(experiment.guidedSteps.length)} تکمیل
                </span>
              </div>
              {experiment.guidedSteps.map((step, idx) => {
                const done = completedStepIds.has(step.id);
                const isCurrent = mode === 'guided' && idx === currentStepIndex && !done;
                return (
                  <div
                    key={step.id}
                    className={`p-3 rounded-lg border text-xs transition-colors ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : isCurrent
                        ? 'bg-amber-500/12 border-amber-500 shadow-sm'
                        : 'bg-[var(--bg-muted)]/60 border-[var(--ink-border)]'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className={`w-4 h-4 shrink-0 mt-0.5 ${isCurrent ? 'text-amber-500' : 'text-[var(--fg-muted)]'}`} />
                      )}
                      <div className="flex-1">
                        <div className="font-extrabold">گام {toPersianDigits(idx + 1)}: {step.title}</div>
                        <p className="text-[var(--fg-muted)] mt-0.5 leading-relaxed">{step.instruction}</p>
                        <span className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)] mono-ltr text-[10px] font-bold">
                          {step.fromPin.replace('bb:', '').replace('inst:', '')} →{' '}
                          {step.toPin.replace('bb:', '').replace('inst:', '')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <div className="flex flex-col gap-4 text-xs">
              <div className="p-3 rounded-lg bg-[var(--bg-muted)]/50 border border-[var(--ink-border)]">
                <h3 className="font-extrabold text-sm mb-1">مبانی نظری آزمایش</h3>
                <p className="text-[var(--fg-muted)] leading-relaxed m-0">{experiment.theorySummary}</p>
              </div>
              <div className="flex flex-col gap-2">
                <h4 className="font-extrabold">فرمول‌های کلیدی</h4>
                {experiment.formulas.map((fm, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-[var(--bg-muted)] border border-[var(--ink-border)] flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold">{fm.label}</span>
                    <span className="mono-ltr text-xs font-bold text-amber-600 dark:text-amber-300">{fm.latexText}</span>
                  </div>
                ))}
              </div>
              {resistors.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h4 className="font-extrabold flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[var(--accent-copper)]" />
                    کد رنگی مقاومت‌های این آزمایش
                  </h4>
                  {resistors.map((r) => {
                    const bands = get4BandColors(r.value);
                    return (
                      <div key={r.id} className="p-2.5 rounded-lg bg-[var(--bg-muted)] border border-[var(--ink-border)] flex items-center justify-between gap-2">
                        <span className="mono-ltr font-bold">{r.label} ({r.value} Ω)</span>
                        <div className="flex items-center gap-1">
                          {bands.map((b, bi) => (
                            <span key={bi} className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border border-[var(--ink-border)] bg-[var(--bg-surface)] flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-xs inline-block border border-black/30" style={{ backgroundColor: b.hex }} />
                              {b.nameFa}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
