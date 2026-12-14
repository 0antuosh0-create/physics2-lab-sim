import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import { DmmDialMode, DmmState, PinId } from '../../engine/types';
import { TerminalJack } from '../workbench/TerminalJack';

interface MultimeterPanelProps {
  dmm: DmmState;
  reading: { display: string; unit: string; isOverload: boolean; isInvalidJack: boolean };
  onChange: (next: DmmState) => void;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  onPinClick: (pinId: PinId) => void;
}

const DIAL_MODES: { mode: DmmDialMode; label: string; desc: string; angle: number }[] = [
  { mode: 'OFF', label: 'OFF', desc: 'خاموش', angle: -75 },
  { mode: 'V_DC', label: 'V DC', desc: 'مستقیم', angle: -45 },
  { mode: 'V_AC', label: 'V AC', desc: 'متناوب', angle: -15 },
  { mode: 'OHM', label: 'Ω', desc: 'مقاومت', angle: 15 },
  { mode: 'MA', label: 'mA', desc: 'میلی‌آمپر', angle: 45 },
  { mode: 'A10', label: '10A', desc: 'آمپر بالا', angle: 75 },
];

export const MultimeterPanel: React.FC<MultimeterPanelProps> = React.memo(({
  dmm, reading, onChange, pendingFromPin, highlightedFromPin, highlightedToPin, onPinClick,
}) => {
  const isError = reading.isOverload || reading.isInvalidJack || dmm.fuseBlown;
  const activeIdx = Math.max(0, DIAL_MODES.findIndex((m) => m.mode === dmm.dial));
  const dialAngle = DIAL_MODES[activeIdx]?.angle ?? -75;
  const handleCycleDial = () => {
    const next = DIAL_MODES[(activeIdx + 1) % DIAL_MODES.length];
    onChange({ ...dmm, dial: next.mode });
  };

  return (
    <section className="instrument-chassis h-full p-3 flex flex-col justify-between gap-2">
      <span className="screw screw-tl" /><span className="screw screw-tr" />
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-extrabold leading-tight">مولتی‌متر دیجیتال (DMM)</h3>
          <span className="mono-ltr text-[10px] text-[var(--fg-muted)]">DMM-6500 · True-RMS</span>
        </div>
        {dmm.fuseBlown && (
          <button type="button" onClick={() => onChange({ ...dmm, fuseBlown: false })}
            className="studio-btn px-2 py-1 text-[10px] font-bold bg-red-600 text-white border-red-700 flex items-center gap-1">
            <RotateCcw className="w-3 h-3" />
            تعویض فیوز
          </button>
        )}
      </div>
      <div className="h-px" style={{ background: 'linear-gradient(90deg, var(--accent-emerald), transparent)' }} />

      <div
        className={`screen screen-on rounded-lg border px-3 py-2 flex items-baseline justify-between gap-2 shadow-inner ${
          dmm.dial === 'OFF'
            ? 'bg-zinc-900 border-zinc-700 text-zinc-500'
            : isError
            ? 'bg-red-950 border-red-700 text-red-200'
            : 'bg-[var(--lcd-bg)] border-[var(--lcd-border)] text-zinc-950'
        }`}
      >
        <span className="mono-ltr text-2xl font-extrabold tracking-tight leading-none">{reading.display}</span>
        <span className="mono-ltr text-xs font-bold opacity-85">{reading.unit}</span>
      </div>

      {dmm.fuseBlown && (
        <div className="rounded-md bg-red-500/15 border border-red-500/50 text-red-600 dark:text-red-300 px-2.5 py-1 text-[10px] font-bold flex items-center gap-1.5 fade-in">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>فیوز رنج mA سوخت! سیم را اصلاح و فیوز را تعویض کنید.</span>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleCycleDial}
          title="کلیک برای چرخش سلکتور مولتی‌متر"
          aria-label="سلکتور چرخان مولتی‌متر"
          className="shrink-0 p-1 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--ink-border)] hover:border-[var(--ink-strong)] cursor-pointer transition-colors"
        >
          <svg width="78" height="72" viewBox="0 0 88 80" className="block">
            {DIAL_MODES.map((item) => {
              const rad = ((item.angle - 90) * Math.PI) / 180;
              const tx = 44 + Math.cos(rad) * 34;
              const ty = 44 + Math.sin(rad) * 34;
              const active = dmm.dial === item.mode;
              return (
                <text key={item.mode} x={tx} y={ty + 3} textAnchor="middle" fontSize="7.2"
                  fontWeight="800" fontFamily="JetBrains Mono, monospace"
                  fill={active ? '#f59e0b' : '#71717a'}>
                  {item.label}
                </text>
              );
            })}
            <circle cx={44} cy={44} r={21} fill="#1e2430" stroke="#475569" strokeWidth={1.6} />
            <circle cx={44} cy={44} r={17} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
            <g transform={`rotate(${dialAngle} 44 44)`}
              style={{ transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
              <rect x={41} y={26} width={6} height={36} rx={3} fill="#334155" stroke="#64748b" strokeWidth={0.8} />
              <circle cx={44} cy={30} r={2} fill="#f59e0b" />
            </g>
          </svg>
        </button>
        <div className="grid grid-cols-3 gap-1 flex-1">
          {DIAL_MODES.map((item) => {
            const active = dmm.dial === item.mode;
            return (
              <button key={item.mode} type="button"
                onClick={() => onChange({ ...dmm, dial: item.mode })}
                title={item.desc}
                className={`studio-btn py-1 px-1 text-center flex flex-col items-center justify-center ${
                  active
                    ? 'bg-amber-500/18 border-amber-500 text-amber-600 dark:text-amber-300'
                    : 'bg-[var(--bg-muted)]/70 text-[var(--fg-primary)]'
                }`}>
                <span className="mono-ltr text-[10px] font-extrabold leading-tight">{item.label}</span>
                <span className="text-[9px] opacity-80 leading-tight">{item.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="terminal-bay mt-auto grid grid-cols-4 gap-1 -mx-3 -mb-3 px-2 py-1.5 rounded-b-xl">
        <TerminalJack pinId="inst:dmm_10a" label="10A" subLabel="فیش قرمز" colorClass="bg-red-700"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:dmm_ma" label="mA" subLabel="فیوزدار" colorClass="bg-amber-500"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:dmm_com" label="COM" subLabel="مشترک" colorClass="bg-zinc-800"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:dmm_v_ohm" label="V/Ω" subLabel="ولتاژ/اهم" colorClass="bg-red-500"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
      </div>
    </section>
  );
});
