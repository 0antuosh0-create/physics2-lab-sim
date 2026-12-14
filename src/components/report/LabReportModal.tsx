import React, { useState } from 'react';
import { X, Printer, Trash2, User, IdCard, FileSpreadsheet } from 'lucide-react';
import { ExperimentDefinition, ReportRow } from '../../experiments/types';
import { BenchState, PlacedComponent } from '../../engine/types';
import { toPersianDigits } from '../../utils/format';

interface LabReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  experiment: ExperimentDefinition;
  rows: ReportRow[];
  onDeleteRow: (rowId: string) => void;
  onClearRows: () => void;
  bench: BenchState;
  components: PlacedComponent[];
}

export const LabReportModal: React.FC<LabReportModalProps> = ({
  isOpen,
  onClose,
  experiment,
  rows,
  onDeleteRow,
  onClearRows,
  bench,
  components,
}) => {
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [conclusion, setConclusion] = useState('');

  if (!isOpen) return null;

  const { columns, xKey, yKey, xLabel, yLabel, theoreticalCurve } =
    experiment.reportConfig;

  const points = rows
    .map((r) => ({
      x: Number(r.values[xKey]),
      y: Number(r.values[yKey]),
    }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .sort((a, b) => a.x - b.x);

  const theoryPoints = theoreticalCurve ? theoreticalCurve(rows, bench, components) : [];

  // Build SVG plot bounds
  const allX = [...points.map((p) => p.x), ...theoryPoints.map((p) => p.x)];
  const allY = [...points.map((p) => p.y), ...theoryPoints.map((p) => p.y)];
  const minX = allX.length ? Math.min(0, ...allX) : 0;
  const maxX = allX.length ? Math.max(...allX, minX + 1) : 10;
  const minY = allY.length ? Math.min(0, ...allY) : 0;
  const maxY = allY.length ? Math.max(...allY, minY + 1) : 10;

  const W = 520;
  const H = 260;
  const PAD = 42;

  const mapX = (x: number) =>
    PAD + ((x - minX) / Math.max(1e-9, maxX - minX)) * (W - PAD * 2);
  const mapY = (y: number) =>
    H - PAD - ((y - minY) / Math.max(1e-9, maxY - minY)) * (H - PAD * 2);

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
  const persianDate = new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto fade-in"
      onClick={onClose}
    >
      <div
        className="print-only-container studio-panel modal-pop w-full max-w-4xl p-6 max-h-[92vh] overflow-y-auto flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ink-border)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="no-print w-9 h-9 rounded-lg bg-teal-500/15 border border-teal-500/35 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4.5 h-4.5 text-[var(--accent-primary)]" />
            </div>
            <div>
              <h2 className="text-lg font-black">{experiment.title}</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                گزارش کار آزمایشگاه فیزیک ۲ — جدول داده‌برداری و نمودار تحلیلی
              </p>
            </div>
          </div>
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="studio-btn px-3 py-1.5 text-xs font-bold bg-teal-600 text-white border-teal-700 flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              چاپ / ذخیره PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن گزارش کار"
              className="studio-btn p-2 bg-[var(--bg-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Student Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="flex flex-col gap-1 font-bold">
            <span className="flex items-center gap-1.5 text-[var(--fg-muted)]">
              <User className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              نام و نام خانوادگی دانشجو
            </span>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="مثلاً سارا محمدی"
              className="rounded-lg border border-[var(--ink-border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 font-bold">
            <span className="flex items-center gap-1.5 text-[var(--fg-muted)]">
              <IdCard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              شماره دانشجویی
            </span>
            <input
              type="text"
              dir="ltr"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="401102345"
              className="mono-ltr rounded-lg border border-[var(--ink-border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-normal"
            />
          </label>
        </div>

        {/* Data Table */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-extrabold">
              جدول داده‌های ثبت‌شده ({toPersianDigits(rows.length)} ردیف)
            </h3>
            {rows.length > 0 && (
              <button
                type="button"
                onClick={onClearRows}
                className="no-print studio-btn px-2 py-1 text-xs font-bold bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/40 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                پاک کردن جدول
              </button>
            )}
          </div>

          {rows.length === 0 ? (
            <div className="p-4 rounded-lg border border-dashed border-[var(--ink-border)] text-center text-xs text-[var(--fg-muted)]">
              هنوز داده‌ای ثبت نشده است. پس از سیم‌بندی مدار، از دکمه «ثبت قرائت» در نوار بالا استفاده کنید.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[var(--ink-border)]">
              <table className="w-full text-xs text-start border-collapse">
                <thead className="bg-[var(--bg-muted)] border-b border-[var(--ink-border)]">
                  <tr>
                    <th className="p-2 border-e border-[var(--ink-border)]">#</th>
                    {columns.map((col) => (
                      <th key={col.key} className="p-2 border-e border-[var(--ink-border)]">
                        {col.label}{' '}
                        <span className="mono-ltr text-[10px] text-[var(--fg-muted)]">
                          ({col.unit})
                        </span>
                      </th>
                    ))}
                    <th className="no-print p-2">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="border-b border-[var(--ink-border)]/40 odd:bg-[var(--bg-surface)] even:bg-[var(--bg-muted)]/30"
                    >
                      <td className="p-2 border-e border-[var(--ink-border)] font-bold">
                        {toPersianDigits(idx + 1)}
                      </td>
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className="p-2 border-e border-[var(--ink-border)] mono-ltr font-bold"
                        >
                          {row.values[col.key]}
                        </td>
                      ))}
                      <td className="no-print p-2">
                        <button
                          type="button"
                          onClick={() => onDeleteRow(row.id)}
                          aria-label="حذف سطر"
                          className="text-red-600 hover:underline font-bold cursor-pointer"
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Auto-Plotted SVG Graph */}
        <div className="rounded-lg border border-[var(--ink-border)] p-3 bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="text-sm font-extrabold">
              نمودار {yLabel} بر حسب {xLabel}
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1">
                <span className="w-3 h-1 bg-sky-500 inline-block" /> داده‌های آزمایشگاهی
              </span>
              {theoryPoints.length > 0 && (
                <span className="flex items-center gap-1">
                  <span className="w-3 h-1 border-b-2 border-dashed border-amber-500 inline-block" />{' '}
                  منحنی تئوری
                </span>
              )}
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-2xl mx-auto h-auto block" style={{ direction: 'ltr' }}>
            <defs>
              <linearGradient id="report-area-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0284c7" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#0284c7" stopOpacity={0} />
              </linearGradient>
            </defs>
            {/* Grid lines */}
            {[0.25, 0.5, 0.75, 1].map((f) => {
              const gy = PAD + (1 - f) * (H - PAD * 2);
              const gx = PAD + f * (W - PAD * 2);
              return (
                <g key={f}>
                  <line x1={PAD} y1={gy} x2={W - PAD} y2={gy} stroke="var(--ink-border)" strokeOpacity={0.18} />
                  <line x1={gx} y1={PAD} x2={gx} y2={H - PAD} stroke="var(--ink-border)" strokeOpacity={0.18} />
                </g>
              );
            })}

            {/* Axes */}
            <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--ink-border)" strokeWidth={2} />
            <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--ink-border)" strokeWidth={2} />

            {/* Axis Labels */}
            <text x={W / 2} y={H - 10} textAnchor="middle" fontSize={11} fontWeight="bold" fill="var(--fg-primary)">
              {xLabel}
            </text>
            <text
              x={14}
              y={H / 2}
              textAnchor="middle"
              fontSize={11}
              fontWeight="bold"
              fill="var(--fg-primary)"
              transform={`rotate(-90 14 ${H / 2})`}
            >
              {yLabel}
            </text>

            {/* Min/Max tick labels */}
            <text x={PAD} y={H - PAD + 14} textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono" fill="var(--fg-muted)">
              {minX.toFixed(1)}
            </text>
            <text x={W - PAD} y={H - PAD + 14} textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono" fill="var(--fg-muted)">
              {maxX.toFixed(1)}
            </text>
            <text x={PAD - 6} y={H - PAD} textAnchor="end" fontSize={9} fontFamily="JetBrains Mono" fill="var(--fg-muted)">
              {minY.toFixed(1)}
            </text>
            <text x={PAD - 6} y={PAD + 4} textAnchor="end" fontSize={9} fontFamily="JetBrains Mono" fill="var(--fg-muted)">
              {maxY.toFixed(1)}
            </text>

            {/* Area under experimental curve */}
            {areaPath && <path d={areaPath} fill="url(#report-area-grad)" />}

            {/* Theoretical Dashed Curve */}
            {theoryPath && (
              <path
                d={theoryPath}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}

            {/* Experimental Curve */}
            {expPath && (
              <path d={expPath} fill="none" stroke="#0284c7" strokeWidth={2.5} />
            )}

            {/* Experimental Data Points */}
            {points.map((p, idx) => (
              <circle
                key={idx}
                cx={mapX(p.x)}
                cy={mapY(p.y)}
                r={4.5}
                fill="#38bdf8"
                stroke="#151519"
                strokeWidth={1.5}
              />
            ))}
          </svg>
        </div>

        {/* Conclusion / Analysis Box */}
        <label className="flex flex-col gap-1 text-xs font-bold">
          تحلیل خطا و نتیجه‌گیری دانشجو
          <textarea
            rows={3}
            value={conclusion}
            onChange={(e) => setConclusion(e.target.value)}
            placeholder="نتایج اندازه‌گیری، درصد خطای نسبی و عوامل خطای آزمایش را بنویسید..."
            className="rounded-lg border border-[var(--ink-border)] bg-[var(--bg-surface)] p-2.5 text-xs font-normal"
          />
        </label>

        {/* Print-only footer */}
        <footer className="print-only pt-3 mt-2 border-t border-zinc-300 text-[11px] text-zinc-600 flex items-center justify-between">
          <span>تولیدشده توسط شبیه‌ساز آزمایشگاه فیزیک ۲</span>
          <span>تاریخ چاپ: {persianDate}</span>
        </footer>
      </div>
    </div>
  );
};
