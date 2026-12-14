import React from 'react';
import { Power, AlertTriangle, Minus, Plus } from 'lucide-react';
import { PinId, PsuState } from '../../engine/types';
import { TerminalJack } from '../workbench/TerminalJack';

interface PowerSupplyPanelProps {
  psu: PsuState;
  actualVoltage: number;
  actualCurrent: number;
  inCurrentLimit: boolean;
  showInternalResControl?: boolean;
  onChange: (next: PsuState) => void;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  onPinClick: (pinId: PinId) => void;
}

export const PowerSupplyPanel: React.FC<PowerSupplyPanelProps> = React.memo(({
  psu, actualVoltage, actualCurrent, inCurrentLimit, showInternalResControl,
  onChange, pendingFromPin, highlightedFromPin, highlightedToPin, onPinClick,
}) => {
  return (
    <section className="instrument-chassis h-full p-3 flex flex-col justify-between gap-2">
      <span className="screw screw-tl" /><span className="screw screw-tr" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              !psu.enabled ? 'bg-zinc-500' : inCurrentLimit ? 'bg-red-500 animate-pulse' : 'bg-emerald-400'
            }`}
            style={psu.enabled && !inCurrentLimit ? { boxShadow: '0 0 8px rgba(52,211,153,0.9)' } : undefined}
          />
          <div>
            <h3 className="text-xs font-extrabold leading-tight">منبع تغذیه DC</h3>
            <span className="mono-ltr text-[10px] text-[var(--fg-muted)]">PSU-2010 · 0–20 V / 1.0 A</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...psu, enabled: !psu.enabled })}
          className={`studio-btn px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5 ${
            psu.enabled ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
          }`}
        >
          <Power className="w-3 h-3" />
          {psu.enabled ? 'روشن' : 'خاموش'}
        </button>
      </div>
      <div className="h-px" style={{ background: 'linear-gradient(90deg, var(--accent-amber), transparent)' }} />

      <div className="studio-bezel screen screen-on px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[10px] text-zinc-400">ولتاژ خروجی</span>
          <span className="mono-ltr text-lg font-bold text-emerald-400 leading-tight" style={{ textShadow: '0 0 10px rgba(52,211,153,0.55)' }}>
            {psu.enabled ? `${actualVoltage.toFixed(2)} V` : '0.00 V'}
          </span>
        </div>
        <div className="h-7 w-px bg-zinc-700/70" />
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-zinc-400">جریان بار</span>
          <span className="mono-ltr text-lg font-bold text-amber-400 leading-tight" style={{ textShadow: '0 0 10px rgba(251,191,36,0.5)' }}>
            {psu.enabled ? `${(actualCurrent * 1000).toFixed(1)} mA` : '0.0 mA'}
          </span>
        </div>
      </div>

      {inCurrentLimit && psu.enabled && (
        <div className="rounded-md bg-red-500/15 border border-red-500/50 text-red-600 dark:text-red-300 px-2.5 py-1 text-[11px] font-bold flex items-center gap-1.5 fade-in">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>محدودیت جریان (CC) فعال است</span>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <label htmlFor="psu-voltage" className="text-[var(--fg-muted)]">ولتاژ تنظیمی</label>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="کاهش ولتاژ"
              onClick={() => onChange({ ...psu, voltage: Math.max(0, psu.voltage - 0.5) })}
              className="studio-btn w-6 h-6 flex items-center justify-center bg-[var(--bg-muted)]">
              <Minus className="w-3 h-3" />
            </button>
            <span className="mono-ltr px-1.5 text-xs">{psu.voltage.toFixed(1)} V</span>
            <button type="button" aria-label="افزایش ولتاژ"
              onClick={() => onChange({ ...psu, voltage: Math.min(20, psu.voltage + 0.5) })}
              className="studio-btn w-6 h-6 flex items-center justify-center bg-[var(--bg-muted)]">
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
        <input id="psu-voltage" type="range" min={0} max={20} step={0.5} value={psu.voltage}
          onChange={(e) => onChange({ ...psu, voltage: Number(e.target.value) })}
          className="w-full accent-amber-500 cursor-pointer" />
      </div>

      {showInternalResControl && (
        <div className="flex items-center justify-between gap-2 text-[11px] bg-[var(--bg-muted)] px-2.5 py-1.5 rounded-lg border border-[var(--ink-border)]">
          <span className="font-bold">مقاومت درونی منبع (r_s):</span>
          <select
            value={psu.internalResistance}
            onChange={(e) => onChange({ ...psu, internalResistance: Number(e.target.value) })}
            className="mono-ltr text-[11px] bg-[var(--bg-surface)] border border-[var(--ink-border)] rounded px-1.5 py-0.5 font-bold"
          >
            <option value={0.05}>0.05 Ω (ایده‌آل)</option>
            <option value={10}>10 Ω</option>
            <option value={18}>18 Ω (استاندارد)</option>
            <option value={25}>25 Ω</option>
          </select>
        </div>
      )}

      <div className="vent mx-1" />
      <div className="terminal-bay mt-auto flex items-center justify-around -mx-3 -mb-3 px-3 py-1.5 rounded-b-xl">
        <TerminalJack pinId="inst:psu_pos" label="PSU +" subLabel="مثبت" colorClass="bg-red-500"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:psu_neg" label="PSU −" subLabel="منفی" colorClass="bg-zinc-800"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
      </div>
    </section>
  );
});
