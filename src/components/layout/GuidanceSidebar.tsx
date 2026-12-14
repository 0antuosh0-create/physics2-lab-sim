import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  AlertOctagon,
  AlertTriangle,
  BookText,
  ListChecks,
  Palette,
} from 'lucide-react';
import { ExperimentDefinition } from '../../experiments/types';
import { LabFault, PlacedComponent } from '../../engine/types';
import { LearningMode } from './HeaderBar';
import { toPersianDigits } from '../../utils/format';
import { get4BandColors } from '../../engine/resistorColorCode';

interface GuidanceSidebarProps {
  experiment: ExperimentDefinition;
  mode: LearningMode;
  completedStepIds: Set<string>;
  currentStepIndex: number;
  faults: LabFault[];
  guidanceFeedback: string | null;
  components: PlacedComponent[];
}

export const GuidanceSidebar: React.FC<GuidanceSidebarProps> = ({
  experiment,
  mode,
  completedStepIds,
  currentStepIndex,
  faults,
  guidanceFeedback,
  components,
}) => {
  const [tab, setTab] = useState<'steps' | 'theory'>('steps');

  const resistors = components.filter((c) => c.kind === 'resistor' && !c.meta?.isUnknown);

  return (
    <aside className="no-print flex flex-col gap-3">
      {/* Live Faults & Safety Banner */}
      {faults.length > 0 && (
        <div className="nb-card p-3 bg-red-50 dark:bg-red-950/50 border-red-600 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-extrabold text-sm">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>تشخیص خطای مدار و ایمنی ({toPersianDigits(faults.length)})</span>
          </div>
          {faults.map((f) => (
            <div
              key={f.id}
              className="border border-red-400/60 bg-[var(--bg-surface)] p-2 text-xs flex flex-col gap-1"
            >
              <div className="font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {f.title}
              </div>
              <p className="text-[var(--fg-primary)] leading-relaxed">{f.description}</p>
              <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                راه‌حل: {f.remediation}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Guided feedback when student tries wrong wire in Guided mode */}
      {guidanceFeedback && (
        <div className="nb-card-sm p-2.5 bg-amber-100 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 text-xs font-bold">
          {guidanceFeedback}
        </div>
      )}

      {/* Main Sidebar Tabs */}
      <div className="nb-card flex flex-col overflow-hidden">
        <div className="grid grid-cols-2 border-b-2 border-[var(--ink-border)]">
          <button
            type="button"
            onClick={() => setTab('steps')}
            className={`py-2 px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'steps'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            مراحل سیم‌بندی
          </button>
          <button
            type="button"
            onClick={() => setTab('theory')}
            className={`py-2 px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 border-s-2 border-[var(--ink-border)] cursor-pointer ${
              tab === 'theory'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
            }`}
          >
            <BookText className="w-4 h-4" />
            تئوری و روابط
          </button>
        </div>

        <div className="p-3 flex flex-col gap-3 max-h-[540px] overflow-y-auto">
          {tab === 'steps' ? (
            <>
              <div>
                <h2 className="text-sm font-black">{experiment.title}</h2>
                <p className="text-xs text-[var(--fg-muted)] mt-1">{experiment.goal}</p>
              </div>

              {mode === 'free' && (
                <div className="p-2 bg-sky-100 dark:bg-sky-950/50 border border-sky-600 text-xs font-semibold">
                  در حالت <strong>تمرین آزاد</strong> محدودیتی برای سیم‌بندی نیست. آزادانه مدار را ببندید و عیب‌یابی زنده را آزمایش کنید.
                </div>
              )}

              <div className="flex flex-col gap-2">
                {experiment.guidedSteps.map((step, idx) => {
                  const done = completedStepIds.has(step.id);
                  const isCurrent = mode === 'guided' && idx === currentStepIndex && !done;
                  return (
                    <div
                      key={step.id}
                      className={`p-2.5 border-2 border-[var(--ink-border)] text-xs transition-colors ${
                        done
                          ? 'bg-emerald-50 dark:bg-emerald-950/35'
                          : isCurrent
                            ? 'bg-amber-100 dark:bg-amber-950/45 shadow-[var(--shadow-sm)]'
                            : 'bg-[var(--bg-muted)]/60 opacity-85'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isCurrent ? 'text-amber-600' : 'text-[var(--fg-muted)]'
                            }`}
                          />
                        )}
                        <div className="flex-1">
                          <div className="font-extrabold">
                            گام {toPersianDigits(idx + 1)}: {step.title}
                          </div>
                          <p className="text-[var(--fg-muted)] mt-0.5 leading-relaxed">
                            {step.instruction}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="px-1.5 py-0.5 bg-[var(--bg-surface)] border border-[var(--ink-border)] mono-ltr font-bold">
                              {step.fromPin.replace('bb:', '').replace('inst:', '')} →{' '}
                              {step.toPin.replace('bb:', '').replace('inst:', '')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3 text-xs">
              <div>
                <h3 className="font-extrabold text-sm mb-1">مبانی نظری آزمایش</h3>
                <p className="text-[var(--fg-muted)] leading-relaxed">
                  {experiment.theorySummary}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <h4 className="font-extrabold">فرمول‌های کلیدی</h4>
                {experiment.formulas.map((fm, i) => (
                  <div
                    key={i}
                    className="p-2 bg-[var(--bg-muted)] border border-[var(--ink-border)] flex flex-col gap-0.5"
                  >
                    <span className="text-[11px] font-bold">{fm.label}</span>
                    <span className="mono-ltr text-xs font-bold text-amber-700 dark:text-amber-300">
                      {fm.latexText}
                    </span>
                  </div>
                ))}
              </div>

              {resistors.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <h4 className="font-extrabold flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5" />
                    جدول کد رنگی مقاومت‌های این آزمایش
                  </h4>
                  {resistors.map((r) => {
                    const bands = get4BandColors(r.value);
                    return (
                      <div
                        key={r.id}
                        className="p-2 bg-[var(--bg-muted)] border border-[var(--ink-border)] flex items-center justify-between gap-2"
                      >
                        <span className="mono-ltr font-bold">
                          {r.label} ({r.value} Ω)
                        </span>
                        <div className="flex items-center gap-1">
                          {bands.map((b, bi) => (
                            <span
                              key={bi}
                              title={b.nameFa}
                              className="px-1.5 py-0.5 text-[10px] font-bold border border-[var(--ink-border)] bg-[var(--bg-surface)] flex items-center gap-1"
                            >
                              <span
                                className="w-2.5 h-2.5 inline-block border border-black/40"
                                style={{ backgroundColor: b.hex }}
                              />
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
      </div>
    </aside>
  );
};
