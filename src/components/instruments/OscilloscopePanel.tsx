import React, { useState } from 'react';
import { Monitor, Wand2 } from 'lucide-react';
import { OscilloscopeState, PinId } from '../../engine/types';
import { TerminalJack } from '../workbench/TerminalJack';

interface OscilloscopePanelProps {
  osc: OscilloscopeState;
  waveforms: {
    timeSpan: number;
    ch1: number[];
    ch2: number[];
    ch1Vpp: number;
    ch2Vpp: number;
    ch1Vrms: number;
    ch2Vrms: number;
    phaseDiffDeg: number;
    ch1Connected: boolean;
    ch2Connected: boolean;
    ch1Floating: boolean;
    ch2Floating: boolean;
  };
  frequencyHz: number;
  onChange: (next: OscilloscopeState) => void;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  onPinClick: (pinId: PinId) => void;
}

const TIME_DIV_OPTIONS = [
  { val: 0.00005, label: '50 μs' },
  { val: 0.0001, label: '100 μs' },
  { val: 0.0002, label: '200 μs' },
  { val: 0.0005, label: '500 μs' },
  { val: 0.001, label: '1 ms' },
  { val: 0.002, label: '2 ms' },
  { val: 0.5, label: '0.5 s' },
  { val: 1.0, label: '1.0 s' },
];
const VOLTS_DIV_OPTIONS = [0.2, 0.5, 1, 2, 5, 10];

export const OscilloscopePanel: React.FC<OscilloscopePanelProps> = React.memo(({
  osc, waveforms, frequencyHz, onChange,
  pendingFromPin, highlightedFromPin, highlightedToPin, onPinClick,
}) => {
  const [cursorIdx, setCursorIdx] = useState<number | null>(null);

  const handleAutoSet = () => {
    const pickVoltsDiv = (vpp: number, current: number) => {
      if (vpp < 0.05) return current;
      const target = vpp / 5.2;
      return VOLTS_DIV_OPTIONS.find((opt) => opt >= target) ?? 10;
    };
    const targetTimeSpan = frequencyHz > 10 ? 2.5 / frequencyHz : osc.timeDiv * 10;
    const targetTimeDiv = targetTimeSpan / 10;
    const bestTimeDiv =
      frequencyHz > 10
        ? TIME_DIV_OPTIONS.reduce((best, curr) =>
            Math.abs(curr.val - targetTimeDiv) < Math.abs(best.val - targetTimeDiv) ? curr : best
          ).val
        : osc.timeDiv;
    onChange({
      ...osc,
      ch1VoltsDiv: pickVoltsDiv(waveforms.ch1Vpp, osc.ch1VoltsDiv),
      ch2VoltsDiv: pickVoltsDiv(waveforms.ch2Vpp, osc.ch2VoltsDiv),
      timeDiv: bestTimeDiv,
    });
  };

  const W = 380;
  const H = 104;
  const midY = H / 2;
  const midX = W / 2;
  const pxPerDivY = H / 8;
  const pxPerDivX = W / 10;

  const buildTracePath = (samples: number[], voltsDiv: number) => {
    if (!samples.length) return '';
    return samples
      .map((v, i) => {
        const x = (i / (samples.length - 1)) * W;
        const y = midY - (v / voltsDiv) * pxPerDivY;
        const clampedY = Math.max(2, Math.min(H - 2, y));
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${clampedY.toFixed(1)}`;
      })
      .join(' ');
  };

  const buildLissajousPath = () => {
    const len = Math.min(waveforms.ch1.length, waveforms.ch2.length);
    if (len < 2) return '';
    const pts: string[] = [];
    for (let i = 0; i < len; i++) {
      const vx = waveforms.ch1[i];
      const vy = waveforms.ch2[i];
      const x = midX + (vx / osc.ch1VoltsDiv) * pxPerDivX;
      const y = midY - (vy / osc.ch2VoltsDiv) * pxPerDivY;
      pts.push(
        `${i === 0 ? 'M' : 'L'} ${Math.max(2, Math.min(W - 2, x)).toFixed(1)} ${Math.max(2, Math.min(H - 2, y)).toFixed(1)}`
      );
    }
    return pts.join(' ');
  };

  const sampleCount = Math.max(waveforms.ch1.length, waveforms.ch2.length);
  const clampedIdx =
    cursorIdx !== null && sampleCount > 1
      ? Math.max(0, Math.min(sampleCount - 1, cursorIdx))
      : null;
  const cursorX = clampedIdx !== null && sampleCount > 1 ? (clampedIdx / (sampleCount - 1)) * W : null;
  const cursorTimeUs =
    clampedIdx !== null && sampleCount > 1
      ? (clampedIdx / (sampleCount - 1)) * waveforms.timeSpan
      : null;
  const cursorV1 = clampedIdx !== null ? waveforms.ch1[clampedIdx] : undefined;
  const cursorV2 = clampedIdx !== null ? waveforms.ch2[clampedIdx] : undefined;

  const formatCursorTime = (sec: number) => {
    if (sec >= 0.1) return `${sec.toFixed(2)}s`;
    if (sec >= 1e-3) return `${(sec * 1e3).toFixed(2)}ms`;
    return `${(sec * 1e6).toFixed(0)}μs`;
  };

  return (
    <section className="instrument-chassis h-full p-2.5 flex flex-col justify-between gap-1.5">
      <span className="screw screw-tl" /><span className="screw screw-tr" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-cyan-500" />
          <div>
            <h3 className="text-xs font-extrabold leading-tight">اسیلوسکوپ دوکاناله (DSO)</h3>
            <span className="mono-ltr text-[9px] text-[var(--fg-muted)]">DSO-2CH · Phosphor Display</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={handleAutoSet}
            title="تنظیم خودکار مقیاس ولتاژ و زمان (Auto-Set)"
            className="studio-btn px-2 py-0.5 text-[11px] font-bold bg-emerald-500/15 border-emerald-500/45 text-emerald-600 dark:text-emerald-300 flex items-center gap-1">
            <Wand2 className="w-3 h-3" />
            Auto
          </button>
          <button type="button" onClick={() => onChange({ ...osc, xyMode: !osc.xyMode })}
            className={`studio-btn px-2.5 py-0.5 text-[11px] font-bold ${
              osc.xyMode
                ? 'bg-purple-500/20 border-purple-500 text-purple-600 dark:text-purple-300'
                : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
            }`}>
            {osc.xyMode ? 'حالت X-Y (لیساژو)' : 'حالت Y-T'}
          </button>
        </div>
      </div>

      <div className="terminal-bay border border-[var(--chassis-border)] rounded-lg grid grid-cols-4 gap-1 py-1 px-1.5">
        <TerminalJack pinId="inst:osc_ch1_tip" label="CH1" subLabel="پراب ۱" colorClass="bg-cyan-500"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:osc_ch1_gnd" label="CH1 GND" subLabel="گیره ۱" colorClass="bg-zinc-800"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:osc_ch2_tip" label="CH2" subLabel="پراب ۲" colorClass="bg-amber-400"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
        <TerminalJack pinId="inst:osc_ch2_gnd" label="CH2 GND" subLabel="گیره ۲" colorClass="bg-zinc-800"
          pendingFromPin={pendingFromPin} highlightedFromPin={highlightedFromPin}
          highlightedToPin={highlightedToPin} onPinClick={onPinClick} />
      </div>

      <div className="studio-bezel screen screen-on p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block cursor-crosshair"
          style={{ direction: 'ltr' }}
          onMouseMove={(e) => {
            if (osc.xyMode || sampleCount < 2) return;
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width <= 0) return;
            const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            setCursorIdx(Math.round(relX * (sampleCount - 1)));
          }}
          onMouseLeave={() => setCursorIdx(null)}
        >
          {Array.from({ length: 9 }).map((_, idx) => (
            <line key={`v-${idx}`} x1={(idx + 1) * (W / 10)} y1={0} x2={(idx + 1) * (W / 10)} y2={H}
              stroke="#193245" strokeWidth={idx === 4 ? 1.1 : 0.55} />
          ))}
          {Array.from({ length: 7 }).map((_, idx) => (
            <line key={`h-${idx}`} x1={0} y1={(idx + 1) * (H / 8)} x2={W} y2={(idx + 1) * (H / 8)}
              stroke="#193245" strokeWidth={idx === 3 ? 1.1 : 0.55} />
          ))}
          {osc.xyMode ? (
            <path d={buildLissajousPath()} fill="none" stroke="#e879f9" strokeWidth={2.1}
              strokeLinejoin="round" className="trace-glow-magenta" />
          ) : (
            <>
              {osc.ch1Enabled && (waveforms.ch1Connected || waveforms.ch1Floating) && (
                <path d={buildTracePath(waveforms.ch1, osc.ch1VoltsDiv)} fill="none"
                  stroke="#22d3ee" strokeWidth={2.1} className="trace-glow" />
              )}
              {osc.ch2Enabled && (waveforms.ch2Connected || waveforms.ch2Floating) && (
                <path d={buildTracePath(waveforms.ch2, osc.ch2VoltsDiv)} fill="none"
                  stroke="#fbbf24" strokeWidth={2.1} className="trace-glow-amber" />
              )}
              {cursorX !== null && (
                <g className="pointer-events-none">
                  <line x1={cursorX} y1={0} x2={cursorX} y2={H} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" opacity={0.85} />
                  {osc.ch1Enabled && (waveforms.ch1Connected || waveforms.ch1Floating) && cursorV1 !== undefined && (
                    <circle
                      cx={cursorX}
                      cy={Math.max(3, Math.min(H - 3, midY - (cursorV1 / osc.ch1VoltsDiv) * pxPerDivY))}
                      r={3.2}
                      fill="#22d3ee"
                      stroke="#04121a"
                      strokeWidth={1.1}
                    />
                  )}
                  {osc.ch2Enabled && (waveforms.ch2Connected || waveforms.ch2Floating) && cursorV2 !== undefined && (
                    <circle
                      cx={cursorX}
                      cy={Math.max(3, Math.min(H - 3, midY - (cursorV2 / osc.ch2VoltsDiv) * pxPerDivY))}
                      r={3.2}
                      fill="#fbbf24"
                      stroke="#04121a"
                      strokeWidth={1.1}
                    />
                  )}
                </g>
              )}
            </>
          )}
        </svg>
        <div className="mt-1.5 pt-1.5 border-t border-cyan-950 grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px] mono-ltr">
          {cursorTimeUs !== null && !osc.xyMode ? (
            <>
              <div className="text-slate-300 font-bold">t: {formatCursorTime(cursorTimeUs)}</div>
              <div className="text-cyan-300 font-bold">V1: {cursorV1 !== undefined ? `${cursorV1.toFixed(2)}V` : '—'}</div>
              <div className="text-amber-300 font-bold">V2: {cursorV2 !== undefined ? `${cursorV2.toFixed(2)}V` : '—'}</div>
              <div className="text-emerald-300 font-bold">Δφ: {waveforms.phaseDiffDeg.toFixed(1)}°</div>
            </>
          ) : (
            <>
              <div className="text-cyan-300 font-bold">CH1: {waveforms.ch1Vpp.toFixed(2)}Vpp</div>
              <div className="text-amber-300 font-bold">CH2: {waveforms.ch2Vpp.toFixed(2)}Vpp</div>
              <div className="text-emerald-300 font-bold">Δφ: {waveforms.phaseDiffDeg.toFixed(1)}°</div>
              <div className="text-zinc-300 font-bold">
                f: {frequencyHz >= 1000 ? `${(frequencyHz / 1000).toFixed(2)}k` : `${frequencyHz}`}Hz
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => onChange({ ...osc, ch1Enabled: !osc.ch1Enabled })}
          aria-pressed={osc.ch1Enabled}
          className={`studio-btn px-2 py-0.5 text-[10px] font-extrabold mono-ltr flex items-center gap-1 ${
            osc.ch1Enabled ? 'bg-cyan-500/18 border-cyan-500 text-cyan-600 dark:text-cyan-300' : 'bg-[var(--bg-muted)] text-[var(--fg-muted)]'
          }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${osc.ch1Enabled ? 'bg-cyan-400' : 'bg-zinc-500'}`} />
          CH1
        </button>
        <button type="button" onClick={() => onChange({ ...osc, ch2Enabled: !osc.ch2Enabled })}
          aria-pressed={osc.ch2Enabled}
          className={`studio-btn px-2 py-0.5 text-[10px] font-extrabold mono-ltr flex items-center gap-1 ${
            osc.ch2Enabled ? 'bg-amber-500/18 border-amber-500 text-amber-600 dark:text-amber-300' : 'bg-[var(--bg-muted)] text-[var(--fg-muted)]'
          }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${osc.ch2Enabled ? 'bg-amber-400' : 'bg-zinc-500'}`} />
          CH2
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-xs min-w-0">
        <label className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 truncate">CH1 V/Div</span>
          <select value={osc.ch1VoltsDiv}
            onChange={(e) => onChange({ ...osc, ch1VoltsDiv: Number(e.target.value) })}
            className="w-full min-w-0 mono-ltr text-[10.5px] bg-[var(--bg-muted)] border border-[var(--ink-border)] rounded px-1 py-0.5 font-bold">
            {VOLTS_DIV_OPTIONS.map((v) => <option key={v} value={v}>{v} V/div</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 truncate">CH2 V/Div</span>
          <select value={osc.ch2VoltsDiv}
            onChange={(e) => onChange({ ...osc, ch2VoltsDiv: Number(e.target.value) })}
            className="w-full min-w-0 mono-ltr text-[10.5px] bg-[var(--bg-muted)] border border-[var(--ink-border)] rounded px-1 py-0.5 font-bold">
            {VOLTS_DIV_OPTIONS.map((v) => <option key={v} value={v}>{v} V/div</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[10px] font-bold text-[var(--fg-muted)] truncate">Time/Div</span>
          <select value={osc.timeDiv}
            onChange={(e) => onChange({ ...osc, timeDiv: Number(e.target.value) })}
            className="w-full min-w-0 mono-ltr text-[10.5px] bg-[var(--bg-muted)] border border-[var(--ink-border)] rounded px-1 py-0.5 font-bold">
            {TIME_DIV_OPTIONS.map((t) => <option key={t.val} value={t.val}>{t.label}/div</option>)}
          </select>
        </label>
      </div>
    </section>
  );
});
