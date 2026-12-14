import React from 'react';
import { PinId, Wire, WireColor } from '../../engine/types';

export const WIRE_HEX: Record<WireColor, string> = {
  red: '#ef4444',
  black: '#1f2937',
  yellow: '#eab308',
  blue: '#2563eb',
  green: '#16a34a',
};

interface WireOverlayProps {
  wires: Wire[];
  pinPositions: Map<PinId, { x: number; y: number }>;
  pendingFromPin: PinId | null;
  activeWireColor: WireColor;
  showCurrentFlow?: boolean;
  isCircuitEnergized?: boolean;
  previewPathRef: React.RefObject<SVGPathElement | null>;
  onRemoveWire: (wireId: string) => void;
  onHoverWire?: (wire: Wire | null) => void;
}

export function buildWireCurvePath(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  indexOffset: number
): string {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) > 220 && Math.abs(dy) > 35) {
    const laneOffset = ((indexOffset % 5) - 2) * 5;
    const isUpperBand = Math.max(p1.y, p2.y) < 235;
    const transitY = isUpperBand
      ? Math.max(12, Math.min(p1.y, p2.y) - 22) + laneOffset
      : Math.max(p1.y, p2.y) + 8 + laneOffset;
    return `M ${p1.x} ${p1.y} C ${p1.x} ${transitY}, ${p2.x} ${transitY}, ${p2.x} ${p2.y}`;
  }
  if (Math.abs(dy) > 48) {
    const laneOffset = ((indexOffset % 5) - 2) * 8;
    const midY = (p1.y + p2.y) / 2 + laneOffset;
    return `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
  }
  const dist = Math.hypot(dx, dy);
  const arch = Math.min(44, Math.max(15, dist * 0.22)) + (indexOffset % 3) * 6;
  const cx1 = p1.x + dx * 0.25;
  const cy1 = p1.y - arch;
  const cx2 = p1.x + dx * 0.75;
  const cy2 = p2.y - arch;
  return `M ${p1.x} ${p1.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p2.x} ${p2.y}`;
}

export const WireOverlay: React.FC<WireOverlayProps> = React.memo(
  ({
    wires, pinPositions, pendingFromPin, activeWireColor,
    showCurrentFlow = false, isCircuitEnergized = false, previewPathRef, onRemoveWire, onHoverWire,
  }) => {
    return (
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
        style={{ direction: 'ltr' }}
      >
        {wires.map((w, idx) => {
          const p1 = pinPositions.get(w.from);
          const p2 = pinPositions.get(w.to);
          if (!p1 || !p2) return null;
          const pathD = buildWireCurvePath(p1, p2, idx);
          const stroke = WIRE_HEX[w.color] ?? '#eab308';
          const isHighZProbe =
            w.from === 'inst:dmm_v_ohm' || w.to === 'inst:dmm_v_ohm' ||
            w.from.startsWith('inst:osc_') || w.to.startsWith('inst:osc_');
          const live = showCurrentFlow && isCircuitEnergized && !isHighZProbe;
          return (
            <g key={w.id} className="group pointer-events-auto cursor-pointer">
              <path d={pathD} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={6.5}
                strokeLinecap="round" transform="translate(0, 1.5)" />
              <path d={pathD} fill="none"
                stroke={w.color === 'black' ? '#d1d5db' : '#0f172a'}
                strokeWidth={5} strokeLinecap="round" opacity={0.8} />
              <path d={pathD} fill="none" stroke={stroke} strokeWidth={3}
                strokeLinecap="round" className="transition-opacity group-hover:opacity-70" />
              <path d={pathD} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1}
                strokeLinecap="round" transform="translate(0, -0.8)" />
              {live && (
                <path d={pathD} fill="none" stroke="#fef08a" strokeWidth={2}
                  strokeDasharray="2 10" strokeLinecap="round"
                  className="animate-wire-flow wire-live" />
              )}
              <circle cx={p1.x} cy={p1.y} r={4} fill={stroke} stroke="#0f172a" strokeWidth={1.3} />
              <circle cx={p1.x} cy={p1.y} r={1.4} fill="rgba(255,255,255,0.55)" />
              <circle cx={p2.x} cy={p2.y} r={4} fill={stroke} stroke="#0f172a" strokeWidth={1.3} />
              <circle cx={p2.x} cy={p2.y} r={1.4} fill="rgba(255,255,255,0.55)" />
              <path d={pathD} fill="none" stroke="transparent" strokeWidth={14}
                onMouseEnter={() => onHoverWire?.(w)}
                onMouseLeave={() => onHoverWire?.(null)}
                onClick={(e) => { e.stopPropagation(); onHoverWire?.(null); onRemoveWire(w.id); }}>
                <title>برای حذف این سیم کلیک کنید</title>
              </path>
            </g>
          );
        })}
        {pendingFromPin && (
          <path
            ref={previewPathRef}
            d=""
            fill="none"
            stroke={WIRE_HEX[activeWireColor]}
            strokeWidth={3}
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }
);
