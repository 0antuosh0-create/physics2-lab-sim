import React from 'react';
import { Magnet } from 'lucide-react';
import { formatFaNumber } from '../../utils/format';

interface SolenoidRigPanelProps {
  positionCm: number;
  fieldMT: number;
  onChangePosition: (cm: number) => void;
}

export const SolenoidRigPanel: React.FC<SolenoidRigPanelProps> = ({
  positionCm, fieldMT, onChangePosition,
}) => {
  const probeX = 20 + ((positionCm + 10) / 20) * 240;
  return (
    <section className="instrument-chassis px-3 py-2 flex flex-col gap-1.5">
      <span className="screw screw-tl" /><span className="screw screw-tr" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Magnet className="w-4 h-4 text-teal-500" />
          <h3 className="text-xs font-extrabold">پایه ریلی سیم‌لوله و تسلامتر</h3>
        </div>
        <span className="mono-ltr text-[11px] font-bold bg-teal-500/15 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded-md border border-teal-500/35"
          style={{ textShadow: '0 0 8px rgba(45,212,191,0.35)' }}>
          B = {fieldMT.toFixed(3)} mT
        </span>
      </div>

      <svg viewBox="0 0 280 34" className="w-full h-[34px] block" style={{ direction: 'ltr' }} aria-hidden>
        <line x1={20} y1={26} x2={260} y2={26} stroke="var(--ink-strong)" strokeWidth={2} strokeLinecap="round" />
        {Array.from({ length: 13 }).map((_, i) => (
          <line key={i} x1={20 + i * 20} y1={26} x2={20 + i * 20} y2={30} stroke="var(--ink-strong)" strokeWidth={1} />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <rect key={i} x={92 + i * 9} y={8} width={5} height={14} rx={2}
            fill="#b45309" stroke="#7c3a08" strokeWidth={0.7} />
        ))}
        <line x1={probeX} y1={4} x2={probeX} y2={26} stroke="#2dd4bf" strokeWidth={2} />
        <circle cx={probeX} cy={6} r={4} fill="#2dd4bf" stroke="#042f2e" strokeWidth={1.2}
          style={{ filter: 'drop-shadow(0 0 4px rgba(45,212,191,0.7))' }} />
      </svg>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-[var(--fg-muted)]">
            موقعیت محوری پیچه / پروب: {formatFaNumber(positionCm, 1)} سانتی‌متر
          </span>
          <span className="mono-ltr">{positionCm.toFixed(1)} cm</span>
        </div>
        <input type="range" min={-10} max={10} step={0.5} value={positionCm}
          onChange={(e) => onChangePosition(Number(e.target.value))}
          className="w-full accent-teal-500 cursor-pointer" />
        <div className="flex justify-between text-[10px] text-[var(--fg-muted)]" dir="ltr">
          <span className="mono-ltr">-10 cm</span>
          <span><span className="mono-ltr">-6 cm</span> (لبه)</span>
          <span><span className="mono-ltr">0 cm</span> (مرکز)</span>
          <span><span className="mono-ltr">+6 cm</span> (لبه)</span>
          <span className="mono-ltr">+10 cm</span>
        </div>
      </div>
    </section>
  );
};
