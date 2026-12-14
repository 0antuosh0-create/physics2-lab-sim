import React from 'react';
import {
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { ExperimentDefinition, GuidedStep } from '../../experiments/types';
import { LabFault } from '../../engine/types';
import { LearningMode } from './HeaderBar';
import { toPersianDigits } from '../../utils/format';

interface CoachBarProps {
  experiment: ExperimentDefinition;
  mode: LearningMode;
  completedCount: number;
  currentStepIndex: number;
  activeStep: GuidedStep | null;
  faults: LabFault[];
  guidanceFeedback: string | null;
  onOpenChecklist: () => void;
}

export const CoachBar: React.FC<CoachBarProps> = ({
  experiment,
  mode,
  completedCount,
  currentStepIndex,
  activeStep,
  faults,
  guidanceFeedback,
  onOpenChecklist,
}) => {
  const totalSteps = experiment.guidedSteps.length;
  const pct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 100;

  return (
    <div className="no-print flex flex-col gap-2">
      <div className="studio-panel px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
        {mode === 'guided' ? (
          activeStep ? (
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 shrink-0">
                گام {toPersianDigits(currentStepIndex + 1)} از {toPersianDigits(totalSteps)}
              </span>
              <div className="flex-1 min-w-[180px] text-xs leading-snug">
                <span className="font-extrabold">{activeStep.title}: </span>
                <span className="text-[var(--fg-muted)]">{activeStep.instruction}</span>
              </div>
              <span className="mono-ltr text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--bg-muted)] border border-[var(--ink-border)] shrink-0">
                {activeStep.fromPin.replace('bb:', '').replace('inst:', '')} →{' '}
                {activeStep.toPin.replace('bb:', '').replace('inst:', '')}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                سیم‌بندی کامل شد. اکنون مقادیر تجهیزات یا جنس مواد را تغییر دهید و نتایج را در گزارش کار ثبت کنید.
              </span>
            </div>
          )
        ) : (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-muted)] flex-1">
            <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
            <span>
              <strong className="text-[var(--fg-primary)]">{experiment.shortTitle}</strong> — حالت تمرین آزاد: بدون محدودیت سیم‌بندی کنید و تشخیص خطای MNA را آزمایش نمایید.
            </span>
          </div>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          {mode === 'guided' && (
            <div className="hidden sm:flex items-center gap-2 w-24">
              <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[10px] font-bold text-[var(--fg-muted)]">
                {toPersianDigits(pct)}٪
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenChecklist}
            className="studio-btn px-2.5 py-1 text-[11px] font-bold bg-[var(--bg-muted)] text-[var(--fg-primary)] flex items-center gap-1.5"
          >
            <ListChecks className="w-3.5 h-3.5" />
            مراحل
          </button>
        </div>
      </div>

      {guidanceFeedback && (
        <div className="studio-subpanel px-3.5 py-2 bg-amber-50 dark:bg-amber-950/35 border-amber-500/50 text-amber-900 dark:text-amber-200 text-xs font-semibold">
          {guidanceFeedback}
        </div>
      )}

      {faults.length > 0 && (
        <div className="studio-panel px-3.5 py-2.5 bg-red-50/90 dark:bg-red-950/40 border-red-500/70 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-extrabold text-xs">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>تشخیص خطای مدار و ایمنی ({toPersianDigits(faults.length)})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {faults.map((f) => (
              <div
                key={f.id}
                className="rounded-lg border border-red-400/40 bg-[var(--bg-surface)] px-3 py-2 text-xs flex flex-col gap-0.5"
              >
                <div className="font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {f.title}
                </div>
                <p className="text-[var(--fg-muted)] leading-relaxed">{f.description}</p>
                <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                  راه‌حل: {f.remediation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
