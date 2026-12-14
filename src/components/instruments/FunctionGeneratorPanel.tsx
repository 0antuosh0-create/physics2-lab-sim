import React from 'react';
import { Power, Activity } from 'lucide-react';
import { FunctionGeneratorState, PinId, WaveformType } from '../../engine/types';
import { TerminalJack } from '../workbench/TerminalJack';

interface FunctionGeneratorPanelProps {
  fg: FunctionGeneratorState;
  onChange: (next: FunctionGeneratorState) => void;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  onPinClick: (pinId: PinId) => void;
}

const WAVEFORMS: { type: WaveformType; label: string; path: string }[] = [
  { type: 'sine', label: 'سینوسی', path: 'M1 6 Q4 0 7 6 T13 6 T19 6' },
  { type: 'square', label: 'مربعی', path: 'M1 9 V3 H7 V9 H13 V3 H19' },
  { type: 'triangle', label: 'مثلثی', path: 'M1 9 L4 3 L8 9 L12 3 L16 9 L19 4' },
];

export const FunctionGeneratorPanel: React.FC<FunctionGeneratorPanelProps> = React.memo(({
  fg, onChange, pendingFromPin, highlightedFromPin, highlightedToPin, onPinClick,
}) => {
  return (
    <section className="instrument-chassis h-full p-3 flex flex-col justify-between gap-2">
      <span className="screw screw-tl" /><span className="screw screw-tr" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-500" />
          <div>
            <h3 className="text-xs font-extrabold leading-tight">ژنراتور تابع (FG)</h3>
            <span className="mono-ltr text-[10px] text-[var(--fg-muted)]">FG-120 · 100 Hz – 12 kHz</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...fg, enabled: !fg.enabled })}
          className={`studio-btn px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5 ${
            fg.enabled ? 'bg-sky-600 text-white border-sky-700' : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
          }`}
        >
          <Power className="w-3 h-3" />
          {fg.enabled ? 'خروجی وصل' : 'خاموش'}
        </button>
      </div>
      <div className="h-px" style={{ background: 'linear-gradient(90deg, var(--accent-blue), transparent)' }} />

      <div className="terminal-bay border border-[var(--chassis-border)] rounded-lg flex items-center justify-around px-3 py-1">
        <TerminalJack pinId="inst:fg_out" label="FG OUT" subLabel="سیگنال" colorClass="bg-red-500"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:fg_gnd" label="FG GND" subLabel="زمین" colorClass="bg-zinc-800"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
      </div>

      <div className="studio-bezel screen screen-on px-3 py-2 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] text-zinc-400">فرکانس</div>
          <div className="mono-ltr text-base font-bold text-sky-400 leading-tight" style={{ textShadow: '0 0 10px rgba(56,189,248,0.55)' }}>
            {fg.frequency >= 1000 ? `${(fg.frequency / 1000).toFixed(2)} kHz` : `${fg.frequency.toFixed(0)} Hz`}
          </div>
        </div>
        <div className="h-7 w-px bg-zinc-700/70" />
        <div className="text-end">
          <div className="text-[10px] text-zinc-400">دامنه پیک‌پیک</div>
          <div className="mono-ltr text-base font-bold text-amber-300 leading-tight" style={{ textShadow: '0 0 10px rgba(251,191,36,0.45)' }}>
            {fg.vpp.toFixed(1)} Vpp
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1">
        {WAVEFORMS.map((wf) => (
          <button key={wf.type} type="button"
            onClick={() => onChange({ ...fg, waveform: wf.type })}
            className={`studio-btn py-1 text-[11px] font-bold flex flex-col items-center gap-0.5 ${
              fg.waveform === wf.type
                ? 'bg-sky-500/18 border-sky-500 text-sky-600 dark:text-sky-300'
                : 'bg-[var(--bg-muted)]/70 text-[var(--fg-primary)]'
            }`}>
            <svg width="20" height="12" viewBox="0 0 20 12" className="block">
              <path d={wf.path} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
            </svg>
            {wf.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between text-[11px] font-bold">
            <label htmlFor="fg-freq" className="text-[var(--fg-muted)]">فرکانس (Hz)</label>
            <span className="mono-ltr">{fg.frequency.toFixed(0)} Hz</span>
          </div>
          <input id="fg-freq" type="range" min={100} max={12000} step={50} value={fg.frequency}
            onChange={(e) => onChange({ ...fg, frequency: Number(e.target.value) })}
            className="w-full accent-sky-500 cursor-pointer" />
        </div>
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between text-[11px] font-bold">
            <label htmlFor="fg-vpp" className="text-[var(--fg-muted)]">ولتاژ پیک‌پیک</label>
            <span className="mono-ltr">{fg.vpp.toFixed(1)} Vpp</span>
          </div>
          <input id="fg-vpp" type="range" min={1} max={16} step={0.5} value={fg.vpp}
            onChange={(e) => onChange({ ...fg, vpp: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer" />
        </div>
      </div>
    </section>
  );
});
