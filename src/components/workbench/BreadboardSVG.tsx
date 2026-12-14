import React, { useMemo, useRef, useState } from 'react';
import {
  ALL_BREADBOARD_PINS, BB_HEIGHT, BB_WIDTH, BREADBOARD_COLS,
  findNearestBreadboardPin, getBreadboardPin, getPinsInStrip, getStripKey,
} from '../../engine/breadboard';
import { CoreMaterialType, PlacedComponent, PinId, Wire } from '../../engine/types';
import { ComponentGraphic } from './ComponentGraphic';

interface BreadboardSVGProps {
  components: PlacedComponent[];
  lampGlow: Map<string, number>;
  selectedComponentId: string | null;
  coreMaterial?: CoreMaterialType;
  pendingFromPin: PinId | null;
  highlightedFromPin: PinId | null;
  highlightedToPin: PinId | null;
  hoveredWire?: Wire | null;
  stripToNode: Map<string, number>;
  nodeVoltagesDC: Map<number, number>;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  onSelectComponent: (compId: string) => void;
  onPinClick: (pinId: PinId) => void;
  onToggleSwitch?: (compId: string) => void;
}

const ROW_LABELS = [
  { label: 'e', y: 86 }, { label: 'd', y: 104 }, { label: 'c', y: 122 },
  { label: 'b', y: 140 }, { label: 'a', y: 158 }, { label: 'f', y: 192 },
  { label: 'g', y: 210 }, { label: 'h', y: 228 }, { label: 'i', y: 246 },
  { label: 'j', y: 264 },
];

const COL_HEADERS = (() => {
  const arr: { col: number; x: number }[] = [];
  for (let c = 1; c <= BREADBOARD_COLS; c++) {
    if (c === 1 || c % 5 === 0) arr.push({ col: c, x: 68 + (c - 1) * 14.2 });
  }
  return arr;
})();

const ALL_SOCKETS_PATH = ALL_BREADBOARD_PINS.map(
  (p) => `M${(p.x - 3.2).toFixed(1)} ${(p.y - 3.2).toFixed(1)}h6.4v6.4h-6.4z`
).join('');

const BreadboardStaticBase: React.FC = React.memo(() => (
  <g>
    <rect x={4} y={4} width={BB_WIDTH - 8} height={BB_HEIGHT - 8} rx={6}
      fill="var(--board-body)" stroke="var(--board-frame)" strokeWidth={2} />
    <rect x={8} y={8} width={BB_WIDTH - 16} height={BB_HEIGHT - 16} rx={4}
      fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={1} opacity={0.6} />
    {[[16, 16], [BB_WIDTH - 16, 16], [16, BB_HEIGHT - 16], [BB_WIDTH - 16, BB_HEIGHT - 16]].map(([sx, sy], i) => (
      <g key={i}>
        <circle cx={sx} cy={sy} r={4} fill="var(--board-screw)" stroke="rgba(0,0,0,0.3)" strokeWidth={0.8} />
        <line x1={sx - 2.2} y1={sy} x2={sx + 2.2} y2={sy} stroke="rgba(0,0,0,0.45)" strokeWidth={0.9} transform={`rotate(38 ${sx} ${sy})`} />
      </g>
    ))}
    {/* Top power rail */}
    <rect x={28} y={16} width={BB_WIDTH - 56} height={42} rx={3} fill="var(--board-gutter)" opacity={0.8} />
    <line x1={88} y1={22} x2={BB_WIDTH - 48} y2={22} stroke="#dc2626" strokeWidth={1.8} />
    <line x1={88} y1={52} x2={BB_WIDTH - 48} y2={52} stroke="#2563eb" strokeWidth={1.8} />
    <text x={56} y={32} fontSize={14} fontWeight="bold" fill="#dc2626">+</text>
    <text x={56} y={50} fontSize={16} fontWeight="bold" fill="#2563eb">−</text>
    {/* Bottom power rail */}
    <rect x={28} y={282} width={BB_WIDTH - 56} height={42} rx={3} fill="var(--board-gutter)" opacity={0.8} />
    <line x1={88} y1={288} x2={BB_WIDTH - 48} y2={288} stroke="#dc2626" strokeWidth={1.8} />
    <line x1={88} y1={318} x2={BB_WIDTH - 48} y2={318} stroke="#2563eb" strokeWidth={1.8} />
    <text x={56} y={298} fontSize={14} fontWeight="bold" fill="#dc2626">+</text>
    <text x={56} y={316} fontSize={16} fontWeight="bold" fill="#2563eb">−</text>
    {/* Center DIP ravine */}
    <rect x={28} y={169} width={BB_WIDTH - 56} height={12} fill="var(--board-gutter)"
      stroke="var(--board-frame)" strokeWidth={0.6} opacity={0.9} />
    <text x={BB_WIDTH / 2} y={178} textAnchor="middle" fontSize={7.5}
      fontFamily="JetBrains Mono, monospace" fill="var(--board-ink)" opacity={0.85}>
      DIP CENTER RAVINE (ISOLATED)
    </text>
    {COL_HEADERS.map((ch) => (
      <g key={ch.col}>
        <text x={ch.x} y={72} textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono, monospace" fill="var(--board-ink)" fontWeight="bold">{ch.col}</text>
        <text x={ch.x} y={278} textAnchor="middle" fontSize={9} fontFamily="JetBrains Mono, monospace" fill="var(--board-ink)" fontWeight="bold">{ch.col}</text>
      </g>
    ))}
    {ROW_LABELS.map((rl) => (
      <g key={rl.label}>
        <text x={44} y={rl.y + 3} textAnchor="middle" fontSize={10} fontFamily="JetBrains Mono, monospace" fill="var(--board-ink)" fontWeight="bold">{rl.label}</text>
        <text x={BB_WIDTH - 36} y={rl.y + 3} textAnchor="middle" fontSize={10} fontFamily="JetBrains Mono, monospace" fill="var(--board-ink)" fontWeight="bold">{rl.label}</text>
      </g>
    ))}
    <path d={ALL_SOCKETS_PATH} fill="var(--board-hole)" stroke="#64748b" strokeWidth={0.5} />
  </g>
));

export const BreadboardSVG: React.FC<BreadboardSVGProps> = React.memo(
  ({
    components, lampGlow, selectedComponentId, coreMaterial, pendingFromPin,
    highlightedFromPin, highlightedToPin, hoveredWire, stripToNode, nodeVoltagesDC, svgRef,
    onSelectComponent, onPinClick, onToggleSwitch,
  }) => {
    const internalRef = useRef<SVGSVGElement | null>(null);
    const activeSvgRef = svgRef ?? internalRef;
    const [hoveredPin, setHoveredPin] = useState<PinId | null>(null);
    const hoveredStrip = hoveredPin ? getStripKey(hoveredPin) : null;
    const hoveredCluster = useMemo(
      () => (hoveredStrip ? getPinsInStrip(hoveredStrip) : []), [hoveredStrip]
    );
    const guidedFromCluster = useMemo(
      () => (highlightedFromPin ? getPinsInStrip(getStripKey(highlightedFromPin)) : []),
      [highlightedFromPin]
    );
    const guidedToCluster = useMemo(
      () => (highlightedToPin ? getPinsInStrip(getStripKey(highlightedToPin)) : []),
      [highlightedToPin]
    );
    const pendingPinGeom = useMemo(
      () => (pendingFromPin ? getBreadboardPin(pendingFromPin) ?? null : null), [pendingFromPin]
    );
    const exactFromGeom = useMemo(
      () => (highlightedFromPin ? getBreadboardPin(highlightedFromPin) ?? null : null),
      [highlightedFromPin]
    );
    const exactToGeom = useMemo(
      () => (highlightedToPin ? getBreadboardPin(highlightedToPin) ?? null : null),
      [highlightedToPin]
    );
    const hoveredVoltage = useMemo(() => {
      if (!hoveredStrip) return null;
      const node = stripToNode.get(hoveredStrip);
      if (node === undefined) return null;
      return nodeVoltagesDC.get(node) ?? 0;
    }, [hoveredStrip, stripToNode, nodeVoltagesDC]);

    const getSvgCoords = (e: React.MouseEvent<SVGSVGElement>) => {
      const svg = activeSvgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * BB_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * BB_HEIGHT,
      };
    };
    const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
      const pt = getSvgCoords(e);
      if (!pt) return;
      const pin = findNearestBreadboardPin(pt.x, pt.y);
      if (pin) onPinClick(pin.id);
    };
    const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
      const pt = getSvgCoords(e);
      if (!pt) return;
      const pin = findNearestBreadboardPin(pt.x, pt.y);
      const nextId = pin ? pin.id : null;
      if (nextId !== hoveredPin) setHoveredPin(nextId);
    };

    return (
      <div className="w-full select-none flex flex-col gap-1.5">
        <div className="w-full overflow-x-auto">
          <svg
            ref={activeSvgRef}
            viewBox={`0 0 ${BB_WIDTH} ${BB_HEIGHT}`}
            className={`w-full min-w-[680px] h-auto block ${hoveredPin ? 'cursor-pointer' : 'cursor-crosshair'}`}
            style={{ direction: 'ltr' }}
            onClick={handleSvgClick}
            onMouseMove={handleSvgMouseMove}
            onMouseLeave={() => setHoveredPin(null)}
          >
            <BreadboardStaticBase />
            {hoveredCluster.length > 1 && (
              <g className="pointer-events-none">
                <line
                  x1={hoveredCluster[0].x} y1={hoveredCluster[0].y}
                  x2={hoveredCluster[hoveredCluster.length - 1].x} y2={hoveredCluster[hoveredCluster.length - 1].y}
                  stroke="#0ea5e9" strokeWidth={3.5} strokeOpacity={0.4} strokeLinecap="round"
                />
                {hoveredCluster.map((p) => (
                  <circle key={p.id} cx={p.x} cy={p.y} r={5} fill="#38bdf8" opacity={0.38} />
                ))}
              </g>
            )}
            <g className="pointer-events-none">
              {guidedFromCluster.map((p) => (
                <circle key={`gf-${p.id}`} cx={p.x} cy={p.y} r={5} fill="#f59e0b" opacity={0.3} />
              ))}
              {guidedToCluster.map((p) => (
                <circle key={`gt-${p.id}`} cx={p.x} cy={p.y} r={5} fill="#10b981" opacity={0.3} />
              ))}
              {exactFromGeom && (
                <circle cx={exactFromGeom.x} cy={exactFromGeom.y} r={7.5} fill="none"
                  stroke="#f59e0b" strokeWidth={2.3} className="animate-pin-pulse" />
              )}
              {exactToGeom && (
                <circle cx={exactToGeom.x} cy={exactToGeom.y} r={7.5} fill="none"
                  stroke="#10b981" strokeWidth={2.3} className="animate-pin-pulse" />
              )}
              {pendingPinGeom && (
                <circle cx={pendingPinGeom.x} cy={pendingPinGeom.y} r={7}
                  fill="#fbbf24" stroke="#151519" strokeWidth={1.4} />
              )}
            </g>
            {components.map((comp) => (
              <ComponentGraphic
                key={comp.id}
                component={comp}
                lampBrightness={lampGlow.get(comp.id) ?? 0}
                isSelected={selectedComponentId === comp.id}
                coreMaterial={coreMaterial}
                onSelect={onSelectComponent}
                onToggleSwitch={onToggleSwitch}
              />
            ))}
          </svg>
        </div>
        <div className="pt-1.5 border-t border-[var(--ink-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)] px-1">
          <div className="flex flex-wrap items-center gap-3">
            <span>کلیک مبدأ ← مقصد (کلیک روی سیم = حذف · Esc = لغو)</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px]">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" style={{ boxShadow: '0 0 5px rgba(245,158,11,0.7)' }} /> مبدأ
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block ms-1.5" style={{ boxShadow: '0 0 5px rgba(16,185,129,0.7)' }} /> مقصد
            </span>
          </div>
          {hoveredPin ? (
            <span className="mono-ltr text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
              {hoveredPin.replace('bb:', '')} ·{' '}
              {hoveredVoltage !== null ? `${hoveredVoltage.toFixed(2)} V DC` : '0.00 V'}
            </span>
          ) : hoveredWire ? (
            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 flex items-center gap-1.5">
              <span className="mono-ltr">
                {hoveredWire.from.replace('bb:', '').replace('inst:', '')} ↔{' '}
                {hoveredWire.to.replace('bb:', '').replace('inst:', '')}
              </span>
              <span>(کلیک = حذف)</span>
            </span>
          ) : (
            <span className="mono-ltr text-[10px]">830-Point Breadboard · Columns 1..63</span>
          )}
        </div>
      </div>
    );
  }
);
