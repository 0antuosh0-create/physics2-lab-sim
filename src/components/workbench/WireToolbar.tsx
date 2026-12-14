import React from 'react';
import { Trash2, Undo2, Wand2, Cable } from 'lucide-react';
import { WireColor } from '../../engine/types';
import { WIRE_HEX } from './WireOverlay';
import { toPersianDigits } from '../../utils/format';

interface WireToolbarProps {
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

export const WireToolbar: React.FC<WireToolbarProps> = ({
  activeColor,
  onSelectColor,
  wireCount,
  pendingFromPin,
  onCancelPending,
  onUndoWire,
  onClearWires,
  onLoadReference,
}) => {
  return (
    <div className="studio-subpanel px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--fg-muted)]">
          <Cable className="w-3.5 h-3.5" />
          سیم:
        </span>
        <div className="flex items-center gap-1">
          {COLOR_OPTIONS.map((opt) => {
            const active = activeColor === opt.color;
            return (
              <button
                key={opt.color}
                type="button"
                onClick={() => onSelectColor(opt.color)}
                title={`رنگ ${opt.label}`}
                aria-label={`رنگ سیم ${opt.label}`}
                className={`studio-btn px-2 py-1 text-[11px] font-bold flex items-center gap-1.5 ${
                  active
                    ? 'bg-amber-500/18 border-amber-500 text-amber-800 dark:text-amber-200'
                    : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/40 shrink-0"
                  style={{ backgroundColor: WIRE_HEX[opt.color] }}
                />
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pendingFromPin && (
          <button
            type="button"
            onClick={onCancelPending}
            className="studio-btn px-2.5 py-1 text-xs font-bold bg-amber-300 text-zinc-950"
          >
            لغو اتصال از <bdi className="mono-ltr">{pendingFromPin.replace('bb:', '').replace('inst:', '')}</bdi>
          </button>
        )}

        <span className="text-xs font-semibold text-[var(--fg-muted)] px-1">
          {toPersianDigits(wireCount)} سیم متصل
        </span>

        <button
          type="button"
          onClick={onUndoWire}
          disabled={wireCount === 0}
          className="studio-btn px-2.5 py-1 text-xs font-bold bg-[var(--bg-muted)] flex items-center gap-1"
        >
          <Undo2 className="w-3.5 h-3.5" />
          واگرد
        </button>

        <button
          type="button"
          onClick={onClearWires}
          disabled={wireCount === 0}
          className="studio-btn px-2.5 py-1 text-xs font-bold bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/40 flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          پاک کردن
        </button>

        <button
          type="button"
          onClick={onLoadReference}
          className="studio-btn px-2.5 py-1 text-xs font-bold bg-amber-500 text-zinc-950 border-amber-600 flex items-center gap-1"
        >
          <Wand2 className="w-3.5 h-3.5" />
          مدار آماده آزمایش
        </button>
      </div>
    </div>
  );
};
