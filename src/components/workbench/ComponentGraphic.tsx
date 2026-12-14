import React from 'react';
import { CoreMaterialType, PlacedComponent } from '../../engine/types';
import { getBreadboardPin } from '../../engine/breadboard';
import { get4BandColors } from '../../engine/resistorColorCode';
import { formatSI } from '../../utils/format';

interface ComponentGraphicProps {
  component: PlacedComponent;
  lampBrightness: number;
  isSelected?: boolean;
  coreMaterial?: CoreMaterialType;
  onSelect?: (id: string) => void;
  onToggleSwitch?: (id: string) => void;
}

export const ComponentGraphic: React.FC<ComponentGraphicProps> = ({
  component, lampBrightness, isSelected, coreMaterial = 'air', onSelect, onToggleSwitch,
}) => {
  const p0 = getBreadboardPin(component.pins[0]);
  const p1 = getBreadboardPin(component.pins[1]);
  if (!p0 || !p1) return null;
  const mx = (p0.x + p1.x) / 2;
  const my = (p0.y + p1.y) / 2;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect?.(component.id);
  };

  const renderLeads = () => (
    <>
      <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
      <circle cx={p0.x} cy={p0.y} r={3.5} fill="#cbd5e1" stroke="#1e293b" strokeWidth={1} />
      <circle cx={p1.x} cy={p1.y} r={3.5} fill="#cbd5e1" stroke="#1e293b" strokeWidth={1} />
    </>
  );

  const labelPlate = (w: number, yOff: number, text: string, color: string) => (
    <g transform={`translate(${mx}, ${my + yOff})`}>
      <rect x={-w / 2} y={-9} width={w} height={14} fill="#10161f" stroke="#2c3d59" strokeWidth={0.8} rx={3} />
      <text x={0} y={1} textAnchor="middle" fontSize={8.5} fill={color}
        fontFamily="JetBrains Mono, monospace" fontWeight="bold">
        {text}
      </text>
    </g>
  );

  const selectionHalo = isSelected ? (
    <rect x={mx - 30} y={my - 20} width={60} height={40} rx={8}
      fill="rgba(45, 212, 191, 0.14)" stroke="#2dd4bf" strokeWidth={1.8} strokeDasharray="4 2" />
  ) : (
    <rect x={mx - 30} y={my - 20} width={60} height={40} rx={8}
      fill="rgba(45, 212, 191, 0.08)" stroke="#2dd4bf" strokeWidth={1.4}
      className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
  );

  if (component.kind === 'resistor') {
    const bands = get4BandColors(component.value);
    const bodyW = Math.min(46, Math.max(32, len * 0.52));
    const bodyH = 14;
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`}>
          <rect x={-bodyW / 2} y={-bodyH / 2} width={bodyW} height={bodyH} rx={3}
            fill={component.meta?.isUnknown ? '#d6d3d1' : '#f3d5a5'} stroke="#151519" strokeWidth={1.5} />
          <rect x={-bodyW / 2 + 1.5} y={-bodyH / 2 + 1.5} width={bodyW - 3} height={3.5} rx={1.5} fill="rgba(255,255,255,0.4)" />
          {!component.meta?.isUnknown ? (
            <>
              <rect x={-bodyW / 2 + 5} y={-bodyH / 2 + 1} width={4} height={bodyH - 2} fill={bands[0].hex} />
              <rect x={-bodyW / 2 + 12} y={-bodyH / 2 + 1} width={4} height={bodyH - 2} fill={bands[1].hex} />
              <rect x={-bodyW / 2 + 19} y={-bodyH / 2 + 1} width={4} height={bodyH - 2} fill={bands[2].hex} />
              <rect x={bodyW / 2 - 8} y={-bodyH / 2 + 1} width={3.5} height={bodyH - 2} fill={bands[3].hex} />
            </>
          ) : (
            <text x={0} y={3.5} textAnchor="middle" fontSize={9} fontWeight="bold" fill="#151519">Rx?</text>
          )}
        </g>
        {labelPlate(54, -15, component.meta?.isUnknown ? component.label : `${component.label} ${formatSI(component.value, 'Ω', 0)}`, '#fbbf24')}
      </g>
    );
  }

  if (component.kind === 'potentiometer') {
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my})`}>
          <rect x={-22} y={-15} width={44} height={30} rx={4} fill="#2563eb" stroke="#151519" strokeWidth={1.6} />
          <rect x={-20} y={-13} width={40} height={5} rx={2} fill="rgba(255,255,255,0.22)" />
          <circle cx={0} cy={0} r={9} fill="#f8fafc" stroke="#151519" strokeWidth={1.5} />
          <line x1={0} y1={0} x2={5} y2={-6} stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" />
        </g>
        {labelPlate(64, -23, `${component.label} ${formatSI(component.value, 'Ω', 0)}`, '#7dd3fc')}
      </g>
    );
  }

  if (component.kind === 'capacitor') {
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`}>
          <rect x={-16} y={-11} width={32} height={22} rx={4} fill="#ea580c" stroke="#151519" strokeWidth={1.6} />
          <rect x={-14} y={-9} width={28} height={4} rx={2} fill="rgba(255,255,255,0.22)" />
          <line x1={-4} y1={-6} x2={-4} y2={6} stroke="#fff7ed" strokeWidth={2} />
          <line x1={4} y1={-6} x2={4} y2={6} stroke="#fff7ed" strokeWidth={2} />
        </g>
        {labelPlate(56, -19, `${component.label} ${formatSI(component.value, 'F', 1)}`, '#fb923c')}
      </g>
    );
  }

  if (component.kind === 'electrolytic_capacitor') {
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`}>
          <rect x={-18} y={-13} width={36} height={26} rx={5} fill="#1d4ed8" stroke="#151519" strokeWidth={1.8} />
          <rect x={-16} y={-11} width={32} height={5} rx={2} fill="rgba(255,255,255,0.18)" />
          <rect x={8} y={-12} width={8} height={24} rx={2} fill="#e2e8f0" />
          <text x={12} y={3.5} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#151519">−</text>
          <text x={-10} y={3.5} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#fde047">+</text>
        </g>
        {labelPlate(60, -21, `${component.label} ${formatSI(component.value, 'F', 0)}`, '#93c5fd')}
      </g>
    );
  }

  if (component.kind === 'inductor' || component.kind === 'coil_primary' || component.kind === 'coil_secondary') {
    const isSec = component.kind === 'coil_secondary';
    const isPrim = component.kind === 'coil_primary';
    const bodyColor = isSec ? '#0d9488' : isPrim ? '#b45309' : '#16a34a';
    const width = isPrim ? 72 : isSec ? 48 : 42;
    const coreColor =
      coreMaterial === 'silicon_steel' ? '#94a3b8' : coreMaterial === 'ferrite' ? '#334155' : null;
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`}>
          {coreColor && (
            <rect x={-width / 2 - 6} y={-5} width={width + 12} height={10} rx={2}
              fill={coreColor} stroke="#0f172a" strokeWidth={1} />
          )}
          <rect x={-width / 2} y={-12} width={width} height={24} rx={3} fill={bodyColor} stroke="#151519" strokeWidth={1.6} />
          {Array.from({ length: isPrim ? 9 : 6 }).map((_, idx) => {
            const xOff = -width / 2 + 6 + idx * ((width - 12) / (isPrim ? 8 : 5));
            return (
              <g key={idx}>
                <line x1={xOff} y1={-11} x2={xOff + 2} y2={11} stroke="#fde68a" strokeWidth={2} />
                <line x1={xOff + 1} y1={-11} x2={xOff + 3} y2={11} stroke="rgba(0,0,0,0.25)" strokeWidth={0.8} />
              </g>
            );
          })}
        </g>
        {labelPlate(72, -20, component.meta?.displayTag ?? `${component.label} ${formatSI(component.value, 'H', 0)}`, '#6ee7b7')}
      </g>
    );
  }

  if (component.kind === 'lamp') {
    const glow = Math.max(0, Math.min(1, lampBrightness));
    const gradId = `lamp-glow-${component.id}`;
    return (
      <g className="group cursor-pointer pointer-events-auto" onClick={handleClick}>
        {selectionHalo}
        {renderLeads()}
        <g transform={`translate(${mx}, ${my})`}>
          {glow > 0.05 && (
            <>
              <defs>
                <radialGradient id={gradId}>
                  <stop offset="0%" stopColor="#fde68a" stopOpacity={0.85} />
                  <stop offset="55%" stopColor="#fbbf24" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                </radialGradient>
              </defs>
              <circle cx={0} cy={0} r={18 + glow * 18} fill={`url(#${gradId})`} />
            </>
          )}
          <circle cx={0} cy={0} r={14}
            fill={glow > 0.1 ? `rgb(254, ${Math.round(240 - glow * 30)}, ${Math.round(200 - glow * 150)})` : '#e2e8f0'}
            stroke="#151519" strokeWidth={1.8} />
          <path d="M -6 3 Q -3 -6 0 2 Q 3 -6 6 3" fill="none"
            stroke={glow > 0.15 ? '#ea580c' : '#475569'} strokeWidth={2} />
        </g>
        {labelPlate(60, -22, component.label, '#fde047')}
      </g>
    );
  }

  if (component.kind === 'switch_spdt' && component.pins.length >= 3) {
    const p2 = getBreadboardPin(component.pins[2]);
    if (!p2) return null;
    const pos = component.meta?.switchPos ?? 'a';
    const minX = Math.min(p0.x, p1.x, p2.x) - 10;
    const maxX = Math.max(p0.x, p1.x, p2.x) + 10;
    const w = Math.max(54, maxX - minX);
    const cx = (minX + maxX) / 2;
    return (
      <g
        className="cursor-pointer pointer-events-auto"
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(component.id);
          onToggleSwitch?.(component.id);
        }}
      >
        {[p0, p1, p2].map((pt, i) => (
          <circle key={i} cx={pt.x} cy={pt.y} r={3.5} fill="#cbd5e1" stroke="#151519" strokeWidth={1.2} />
        ))}
        <rect x={cx - w / 2} y={p0.y - 16} width={w} height={30} rx={4} fill="#2b3648" stroke="#151519" strokeWidth={1.8} />
        <rect x={pos === 'a' ? cx - w / 2 + 5 : cx + 3} y={p0.y - 11} width={w / 2 - 8} height={20} rx={2.5}
          fill={pos === 'a' ? '#10b981' : '#f59e0b'} stroke="#151519" strokeWidth={1.3} />
        <text x={cx} y={p0.y - 21} textAnchor="middle" fontSize={9.5} fontWeight="bold"
          fill={pos === 'a' ? '#10b981' : '#f59e0b'}>
          {pos === 'a' ? 'کلید: شارژ (کلیک برای تغییر)' : 'کلید: دشارژ (کلیک برای تغییر)'}
        </text>
      </g>
    );
  }

  return null;
};
