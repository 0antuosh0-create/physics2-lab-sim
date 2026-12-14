import React from 'react';
import { PinId } from '../../engine/types';

interface TerminalJackProps {
  pinId: PinId;
  label: string;
  subLabel?: string;
  colorClass: string;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  onPinClick: (pinId: PinId) => void;
}

export const TerminalJack: React.FC<TerminalJackProps> = React.memo(
  ({ pinId, label, subLabel, colorClass, pendingFromPin, highlightedFromPin, highlightedToPin, onPinClick }) => {
    const isPending = pendingFromPin === pinId;
    const isFrom = highlightedFromPin === pinId;
    const isTo = highlightedToPin === pinId;
    return (
      <button
        type="button"
        onClick={() => onPinClick(pinId)}
        aria-label={`ترمینال ${label}`}
        className={`group relative flex flex-col items-center gap-1 px-1.5 py-1 rounded-md transition-transform active:scale-95 cursor-pointer ${
          isPending ? 'scale-105' : ''
        }`}
      >
        <span className="mono-ltr text-[10px] font-bold leading-none text-[var(--fg-primary)]">{label}</span>
        {subLabel && <span className="text-[9px] leading-none text-[var(--fg-muted)]">{subLabel}</span>}
        <div
          data-pin-id={pinId}
          className={`relative w-7 h-7 rounded-full border-2 border-[var(--ink-strong)] flex items-center justify-center ${colorClass} ${
            isFrom
              ? 'ring-4 ring-amber-400 animate-pulse'
              : isTo
              ? 'ring-4 ring-emerald-400 animate-pulse'
              : isPending
              ? 'ring-4 ring-sky-400'
              : 'group-hover:ring-2 group-hover:ring-[var(--accent-primary)]'
          }`}
          style={{
            boxShadow:
              'inset 0 2px 3px rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.4), 0 1px 3px rgba(0,0,0,0.4)',
          }}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-zinc-950 border border-zinc-400"
            style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.9)' }} />
        </div>
      </button>
    );
  }
);
