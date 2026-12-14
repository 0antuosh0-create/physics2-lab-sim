import React, { useState } from 'react';
import {
  Layers, BookOpen, LineChart, CheckCircle2, Circle, Palette,
  PlusCircle, FileSpreadsheet, Trash2, ChevronDown, ChevronUp, Inbox,
} from 'lucide-react';
import { ExperimentDefinition, ReportRow } from '../../experiments/types';
import { BenchState, CircuitSolution, PlacedComponent } from '../../engine/types';
import { get4BandColors } from '../../engine/resistorColorCode';
import { MaterialInspector } from '../materials/MaterialInspector';
import { LearningMode } from '../layout/HeaderBar';
import { toPersianDigits } from '../../utils/format';

export type DockTab = 'materials' | 'theory' | 'data';

interface WorkbenchDockProps {
  experiment: ExperimentDefinition;
  mode: LearningMode;
  completedStepIds: Set<string>;
  currentStepIndex: number;
  components: PlacedComponent[];
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  bench: BenchState;
  onChangeBench: (updater: (prev: BenchState) => BenchState) => void;
  solution: CircuitSolution;
  rows: ReportRow[];
  onCaptureRow: () => void;
  onDeleteRow: (rowId: string) => void;
  onClearRows: () => void;
  onOpenReportModal: () => void;
}

export const WorkbenchDock: React.FC<WorkbenchDockProps> = React.memo(
  ({
    experiment, mode, completedStepIds, currentStepIndex, components,
    selectedComponentId, onSelectComponent, bench, onChangeBench, solution,
    rows, onCaptureRow, onDeleteRow, onClearRows, onOpenReportModal,
  }) => {
    const [activeTab, setActiveTab] = useState<DockTab>('materials');
    const [collapsed, setCollapsed] = useState<boolean>(false);
    const resistors = components.filter((c) => c.kind === 'resistor' && !c.meta?.isUnknown);

    const { columns, xKey, yKey, xLabel, yLabel, theoreticalCurve } = experiment.reportConfig;
    const points = rows
      .map((r) => ({ x: Number(r.values[xKey]), y: Number(r.values[yKey]) }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      .sort((a, b) => a.x - b.x);
    const theoryPoints = theoreticalCurve ? theoreticalCurve(rows, bench, components) : [];
    const allX = [...points.map((p) => p.x), ...theoryPoints.map((p) => p.x)];
    const allY = [...points.map((p) => p.y), ...theoryPoints.map((p) => p.y)];
    const minX = allX.length ? Math.min(0, ...allX) : 0;
    const maxX = allX.length ? Math.max(...allX, minX + 1) : 10;
    const minY = allY.length ? Math.min(0, ...allY) : 0;
    const maxY = allY.length ? Math.max(...allY, minY + 1) : 10;
    const W = 380;
    const H = 165;
    const PAD = 28;
    const mapX = (x: number) => PAD + ((x - minX) / Math.max(1e-9, maxX - minX)) * (W - PAD * 2);
    const mapY = (y: number) => H - PAD - ((y - minY) / Math.max(1e-9, maxY - minY)) * (H - PAD * 2);
    const expPath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
      .join(' ');
    const theoryPath = theoryPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.x).toFixed(1)} ${mapY(p.y).toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 1
        ? `${expPath} L ${mapX(points[points.length - 1].x).toFixed(1)} ${H - PAD} L ${mapX(points[0].x).toFixed(1)} ${H - PAD} Z`
        : '';

    const tabs: { id: DockTab; label: string; icon: React.ReactNode }[] = [
      { id: 'materials', label: 'آزمایشگاه مواد و متالورژی', icon: <Layers className="w-3.5 h-3.5" /> },
      { id: 'theory', label: 'مراحل، تئوری و کد رنگی', icon: <BookOpen className="w-3.5 h-3.5" /> },
      { id: 'data', label: 'داده‌های ثبت‌شده و نمودار زنده', icon: <LineChart className="w-3.5 h-3.5" /> },
    ];

    return (
      <section className="no-print chrome-shell flex flex-col min-h-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--ink-border)] bg-[var(--bg-muted)]/45 shrink-0">
          <div className="flex items-center gap-1" role="tablist" aria-label="بخش‌های زیرین میز کار">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => { setActiveTab(t.id); setCollapsed(false); }}
                className={`studio-btn px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1.5 ${
                  activeTab === t.id && !collapsed
                    ? 'bg-teal-600 text-white border-teal-700 shadow-sm'
                    : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                {t.icon}
                {t.label}
                {t.id === 'data' && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] ${activeTab === 'data' && !collapsed ? 'bg-black/20' : 'bg-[var(--bg-muted)]'}`}>
                    {toPersianDigits(rows.length)}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {activeTab === 'data' && !collapsed && (
              <>
                <button type="button" onClick={onCaptureRow}
                  className="studio-btn px-2.5 py-1 text-[11px] font-bold bg-teal-600 text-white border-teal-700 flex items-center gap-1">
                  <PlusCircle className="w-3.5 h-3.5" />
                  ثبت داده
                </button>
                <button type="button" onClick={onOpenReportModal}
                  className="studio-btn px-2.5 py-1 text-[11px] font-bold bg-[var(--bg-surface)] text-[var(--fg-primary)] flex items-center gap-1">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  گزارش PDF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'باز کردن پنل پایینی' : 'جمع کردن پنل پایینی'}
              title={collapsed ? 'باز کردن پنل' : 'جمع کردن پنل'}
              className="studio-btn px-2 py-1 text-[10.5px] font-bold bg-[var(--bg-surface)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] flex items-center gap-1"
            >
              {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{collapsed ? 'باز کردن' : 'جمع کردن'}</span>
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="p-2.5 overflow-y-auto flex-1 min-h-0">
            {activeTab === 'materials' && (
              <MaterialInspector
                expId={experiment.id}
                components={components}
                selectedComponentId={selectedComponentId}
                onSelectComponent={onSelectComponent}
                bench={bench}
                onChangeBench={onChangeBench}
                solution={solution}
              />
            )}

            {activeTab === 'theory' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
                <div className="lg:col-span-6 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-[11px] text-[var(--fg-primary)]">
                      چک‌لیست سیم‌بندی ({toPersianDigits(completedStepIds.size)} از {toPersianDigits(experiment.guidedSteps.length)})
                    </h3>
                    <span className="text-[10px] text-[var(--fg-muted)]">{experiment.shortTitle}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {experiment.guidedSteps.map((step, idx) => {
                      const done = completedStepIds.has(step.id);
                      const isCurrent = mode === 'guided' && idx === currentStepIndex && !done;
                      return (
                        <div key={step.id}
                          className={`p-2 rounded-lg border text-[11px] flex items-start gap-1.5 ${
                            done ? 'bg-emerald-500/10 border-emerald-500/40'
                              : isCurrent ? 'bg-amber-500/12 border-amber-500'
                              : 'bg-[var(--bg-muted)]/50 border-[var(--ink-border)]'
                          }`}>
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isCurrent ? 'text-amber-500' : 'text-[var(--fg-muted)]'}`} />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-extrabold leading-tight">{toPersianDigits(idx + 1)}. {step.title}</div>
                            <div className="mono-ltr text-[10px] text-[var(--fg-muted)] mt-0.5">
                              {step.fromPin.replace('bb:', '').replace('inst:', '')} →{' '}
                              {step.toPin.replace('bb:', '').replace('inst:', '')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="lg:col-span-6 flex flex-col gap-2">
                  <div className="p-2.5 rounded-lg bg-[var(--bg-muted)]/45 border border-[var(--ink-border)]">
                    <div className="font-extrabold text-[11px] mb-1">مبانی نظری و فرمول‌ها</div>
                    <p className="text-[11px] text-[var(--fg-muted)] leading-relaxed m-0 mb-2">{experiment.theorySummary}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {experiment.formulas.map((fm, i) => (
                        <div key={i} className="px-2 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)] flex items-center gap-2">
                          <span className="text-[10px] font-bold">{fm.label}:</span>
                          <span className="mono-ltr text-[11px] font-bold text-amber-600 dark:text-amber-300">{fm.latexText}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {resistors.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-[var(--bg-muted)]/45 border border-[var(--ink-border)]">
                      <div className="font-extrabold text-[11px] mb-1.5 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-[var(--accent-copper)]" />
                        کد رنگی ۴ نواره‌ای مقاومت‌ها
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {resistors.map((r) => {
                          const bands = get4BandColors(r.value);
                          return (
                            <div key={r.id} className="px-2 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)] flex items-center gap-2 text-[10px]">
                              <span className="mono-ltr font-bold">{r.label} ({r.value} Ω)</span>
                              <div className="flex items-center gap-1">
                                {bands.map((b, bi) => (
                                  <span key={bi} className="px-1 py-0.2 rounded border border-[var(--ink-border)] flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-xs inline-block border border-black/30" style={{ backgroundColor: b.hex }} />
                                    {b.nameFa}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
                <div className="lg:col-span-7 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold">
                      جدول داده‌های ثبت‌شده ({toPersianDigits(rows.length)} ردیف)
                    </span>
                    {rows.length > 0 && (
                      <button type="button" onClick={onClearRows}
                        className="studio-btn px-2 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-500/10 flex items-center gap-1">
                        <Trash2 className="w-3 h-3" />
                        پاک‌کردن همه
                      </button>
                    )}
                  </div>
                  {rows.length === 0 ? (
                    <div className="p-5 rounded-lg border border-dashed border-[var(--ink-border)] text-center text-[11px] text-[var(--fg-muted)] flex flex-col items-center gap-2">
                      <Inbox className="w-6 h-6 text-[var(--ink-strong)]" />
                      هنوز داده‌ای ثبت نشده است. مدار را تغذیه کنید و دکمه «ثبت داده» را بزنید.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-[var(--ink-border)]">
                      <table className="w-full text-[11px] text-start border-collapse">
                        <thead className="bg-[var(--bg-muted)]">
                          <tr>
                            <th className="px-2 py-1.5 text-start font-extrabold">#</th>
                            {columns.map((col) => (
                              <th key={col.key} className="px-2 py-1.5 text-start font-extrabold">
                                {col.label}{' '}
                                {col.unit && <span className="mono-ltr text-[9px] text-[var(--fg-muted)]">({col.unit})</span>}
                              </th>
                            ))}
                            <th className="px-2 py-1.5 text-end">حذف</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={r.id} className="border-t border-[var(--ink-border)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)]/40 transition-colors">
                              <td className="px-2 py-1 font-bold">{toPersianDigits(i + 1)}</td>
                              {columns.map((col) => (
                                <td key={col.key} className="px-2 py-1 mono-ltr">{String(r.values[col.key] ?? '-')}</td>
                              ))}
                              <td className="px-2 py-1 text-end">
                                <button type="button" onClick={() => onDeleteRow(r.id)} aria-label="حذف سطر"
                                  className="text-red-500 hover:text-red-600 cursor-pointer">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div className="lg:col-span-5 rounded-lg bg-[#0a121c] border border-[#22304a] p-2 flex flex-col gap-1 screen">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span className="font-bold">{yLabel} بر حسب {xLabel}</span>
                    <div className="flex items-center gap-2 text-[9px]">
                      <span className="flex items-center gap-1 text-amber-400">
                        <span className="w-2 h-0.5 bg-amber-400 inline-block" /> تجربی
                      </span>
                      {theoryPoints.length > 1 && (
                        <span className="flex items-center gap-1 text-teal-400">
                          <span className="w-2 h-0.5 bg-teal-400 inline-block" /> تئوری
                        </span>
                      )}
                    </div>
                  </div>
                  <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[145px]" style={{ direction: 'ltr' }}>
                    <defs>
                      <linearGradient id="dock-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.26} />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    {[0.25, 0.5, 0.75].map((f) => (
                      <line key={f} x1={PAD} y1={PAD + f * (H - PAD * 2)} x2={W - PAD} y2={PAD + f * (H - PAD * 2)}
                        stroke="#1c2a3d" strokeWidth={0.7} />
                    ))}
                    <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#475569" strokeWidth={1} />
                    <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="#475569" strokeWidth={1} />
                    {areaPath && <path d={areaPath} fill="url(#dock-area)" />}
                    {theoryPath && <path d={theoryPath} fill="none" stroke="#2dd4bf" strokeWidth={1.5} strokeDasharray="4 3" />}
                    {expPath && <path d={expPath} fill="none" stroke="#f59e0b" strokeWidth={2} className="trace-glow-amber" />}
                    {points.map((p, idx) => (
                      <circle key={idx} cx={mapX(p.x)} cy={mapY(p.y)} r={3.2} fill="#fbbf24" stroke="#0f172a" strokeWidth={1} />
                    ))}
                    <text x={W / 2} y={H - 6} textAnchor="middle" fontSize={9} fill="#94a3b8" fontFamily="JetBrains Mono, monospace">
                      {minX.toFixed(1)} .. {maxX.toFixed(1)}
                    </text>
                    <text x={PAD - 5} y={PAD + 4} textAnchor="end" fontSize={8} fill="#64748b" fontFamily="JetBrains Mono, monospace">
                      {maxY.toFixed(1)}
                    </text>
                  </svg>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }
);
