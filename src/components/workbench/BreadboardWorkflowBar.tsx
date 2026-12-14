import React from 'react';
import {
  CheckCircle2, AlertOctagon, AlertTriangle, ListChecks, Undo2, Trash2, Wand2, Sparkles, Cable,
} from 'lucide-react';
import { ExperimentDefinition, GuidedStep } from '../../experiments/types';
import { LabFault, WireColor } from '../../engine/types';
import { LearningMode } from '../layout/HeaderBar';
import { WIRE_HEX } from './WireOverlay';
import { toPersianDigits } from '../../utils/format';

interface BreadboardWorkflowBarProps {
  experiment: ExperimentDefinition;
  mode: LearningMode;
  completedCount: number;
  currentStepIndex: number;
  activeStep: GuidedStep | null;
  faults: LabFault[];
  guidanceFeedback: string | null;
  onOpenChecklist: () => void;
  activeColor: WireColor;
  onSelectColor: (c: WireColor) => void;
  wireCount: number;
  pendingFromPin: string | null;
  onCancelPending: () => void;
  onUndoWire: () => void;
  onClearWires: () => void;
  onLoadReference: () => void;
}

const COLOR_OPTIONS: { color: WireColor; label: string }[] = [
  { color: 'red', label: 'قرمز' },
  { color: 'black', label: 'مشکی' },
  { color: 'yellow', label: 'زرد' },
  { color: 'blue', label: 'آبی' },
  { color: 'green', label: 'سبز' },
];

export const BreadboardWorkflowBar: React.FC<BreadboardWorkflowBarProps> = ({
  experiment, mode, completedCount, currentStepIndex, activeStep, faults,
  guidanceFeedback, onOpenChecklist, activeColor, onSelectColor, wireCount,
  pendingFromPin, onCancelPending, onUndoWire, onClearWires, onLoadReference,
}) => {
  const totalSteps = experiment.guidedSteps.length;
  const pct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 100;

  return (
    <div className="relative z-30 flex flex-col gap-1.5 min-w-0">
      <div className="chrome-shell px-2.5 py-2 flex flex-col gap-1.5 min-w-0">
        {/* Tier A: Dedicated Mission Strip (never crushed or overlapped by wire controls) */}
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
            {mode === 'guided' ? (
              activeStep ? (
                <>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35 shrink-0">
                    گام {toPersianDigits(currentStepIndex + 1)}/{toPersianDigits(totalSteps)}
                  </span>
                  <div className="hidden md:block w-14 h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden shrink-0">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--accent-primary), #5eead4)' }}
                    />
                  </div>
                  <p className="text-[11px] leading-snug m-0 min-w-0 flex-1 text-[var(--fg-primary)]">
                    <strong className="font-extrabold">{activeStep.title}: </strong>
                    <span className="text-[var(--fg-muted)]">{activeStep.instruction}</span>
                  </p>
                </>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>سیم‌بندی تکمیل شد؛ آماده آزمایش و ثبت قرائت</span>
                </div>
              )
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-copper)] shrink-0" />
                <span>
                  <strong className="text-[var(--fg-primary)]">{experiment.shortTitle}</strong> — حالت تمرین آزاد
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {mode === 'guided' && activeStep && (
              <span className="mono-ltr text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--bg-muted)] text-[var(--fg-primary)] border border-[var(--ink-border)] hidden sm:inline-block">
                {activeStep.fromPin.replace('bb:', '').replace('inst:', '')} →{' '}
                {activeStep.toPin.replace('bb:', '').replace('inst:', '')}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenChecklist}
              title="فهرست مراحل سیم‌بندی"
              className="studio-btn px-2 py-1 text-[10px] font-bold bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] flex items-center gap-1 shrink-0"
            >
              <ListChecks className="w-3 h-3" />
              <span>مراحل</span>
            </button>
          </div>
        </div>

        {/* Tier B: Ergonomic Wire Spool & Actions */}
        <div className="pt-1.5 border-t border-[var(--ink-border)]/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-[var(--bg-muted)]/70 border border-[var(--ink-border)]"
              role="radiogroup"
              aria-label="رنگ سیم"
            >
              {COLOR_OPTIONS.map((opt) => {
                const active = activeColor === opt.color;
                return (
                  <button
                    key={opt.color}
                    type="button"
                    onClick={() => onSelectColor(opt.color)}
                    title={`رنگ سیم ${opt.label}`}
                    aria-label={`رنگ سیم ${opt.label}`}
                    aria-checked={active}
                    role="radio"
                    className="w-6 h-6 rounded-md flex items-center justify-center cursor-pointer hover:bg-[var(--bg-surface)]/70 transition-colors"
                  >
                    <span
                      className={`w-4 h-4 rounded-full transition-transform block ${
                        active
                          ? 'ring-2 ring-teal-500 ring-offset-1 ring-offset-[var(--bg-chrome)] scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: WIRE_HEX[opt.color], border: '1px solid rgba(0,0,0,0.35)' }}
                    />
                  </button>
                );
              })}
            </div>

            <span className="text-[10.5px] font-bold text-[var(--fg-muted)] px-1 flex items-center gap-1">
              <Cable className="w-3.5 h-3.5" />
              {toPersianDigits(wireCount)} سیم
            </span>

            {pendingFromPin && (
              <button
                type="button"
                onClick={onCancelPending}
                className="studio-btn px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-200"
              >
                لغو <bdi className="mono-ltr">{pendingFromPin.replace('bb:', '').replace('inst:', '')}</bdi>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-[var(--ink-border)] bg-[var(--bg-surface)] overflow-hidden">
              <button
                type="button"
                onClick={onUndoWire}
                disabled={wireCount === 0}
                title="واگرد آخرین سیم"
                className="px-2 py-1 text-[10.5px] font-bold text-[var(--fg-primary)] hover:bg-[var(--bg-muted)] disabled:opacity-40 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <Undo2 className="w-3 h-3" />
                واگرد
              </button>
              <div className="w-px h-4 bg-[var(--ink-border)]" />
              <button
                type="button"
                onClick={onClearWires}
                disabled={wireCount === 0}
                title="حذف همه سیم‌ها"
                className="px-2 py-1 text-[10.5px] font-bold text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                پاک کردن
              </button>
            </div>
            <button
              type="button"
              onClick={onLoadReference}
              className="studio-btn px-2.5 py-1 text-[10.5px] font-extrabold bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/45 hover:bg-teal-600 hover:text-white flex items-center gap-1"
            >
              <Wand2 className="w-3 h-3" />
              مدار آماده آزمایش
            </button>
          </div>
        </div>
      </div>

      {guidanceFeedback && (
        <div className="px-3 py-1.5 rounded-lg bg-amber-500/12 border border-amber-500/45 text-amber-800 dark:text-amber-200 text-[11px] font-semibold fade-in">
          {guidanceFeedback}
        </div>
      )}
      {faults.length > 0 && (
        <div className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/50 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] fade-in">
          <span className="font-extrabold text-red-600 dark:text-red-300 flex items-center gap-1">
            <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
            هشدار مدار ({toPersianDigits(faults.length)}):
          </span>
          {faults.map((f) => (
            <span key={f.id} className="text-red-600 dark:text-red-200 flex items-center gap-1 font-medium">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              <strong>{f.title}:</strong> {f.description} ({f.remediation})
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
