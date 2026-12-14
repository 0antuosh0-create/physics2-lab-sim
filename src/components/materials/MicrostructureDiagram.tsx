import React from 'react';

interface MicrostructureDiagramProps {
  materialId: string;
  tempK: number;
  lampGlow?: number;
}

const DIAGRAM_BG = '#0a121c';

export const MicrostructureDiagram: React.FC<MicrostructureDiagramProps> = React.memo(
  ({ materialId, tempK, lampGlow = 0 }) => {
    const phononIntensity = Math.min(1, Math.max(0.08, (tempK - 290) / 1900));
    const jitterPx = 1 + phononIntensity * 3.5;

    // 1. Magnetic cores (air, laminated silicon steel, Mn-Zn ferrite)
    if (
      materialId === 'air_core' ||
      materialId === 'silicon_steel' ||
      materialId === 'mnzn_ferrite'
    ) {
      const isSteel = materialId === 'silicon_steel';
      const isFerrite = materialId === 'mnzn_ferrite';
      return (
        <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-extrabold text-teal-700 dark:text-teal-300">
              شماتیک ریزساختار و شار مغناطیسی
            </span>
            <span className="mono-ltr text-[var(--fg-muted)] font-bold">
              {isSteel ? 'μr≈4.2 | Laminated' : isFerrite ? 'μr≈6.5 | Spinel' : 'μr=1.0 | Air'}
            </span>
          </div>
          <svg
            viewBox="0 0 260 110"
            className="w-full h-[106px] rounded-md border border-[#22304a]"
            style={{ background: DIAGRAM_BG }}
            role="img"
            aria-label="شماتیک هسته مغناطیسی"
          >
            {/* Copper coil turns top/bottom */}
            {[40, 72, 104, 136, 168, 200].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy={14} r={5} fill="#d97706" stroke="#fbbf24" strokeWidth={1} />
                <circle cx={cx} cy={96} r={5} fill="#d97706" stroke="#fbbf24" strokeWidth={1} />
              </g>
            ))}

            {/* Core body */}
            {isSteel && (
              <g>
                {[28, 42, 56, 70].map((y) => (
                  <rect
                    key={y}
                    x={30}
                    y={y}
                    width={200}
                    height={10}
                    rx={1.5}
                    fill="#334155"
                    stroke="#94a3b8"
                    strokeWidth={0.8}
                  />
                ))}
                {/* Blocked small eddy loops inside thin laminations */}
                <ellipse
                  cx={86}
                  cy={47}
                  rx={10}
                  ry={2.8}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth={1.1}
                  strokeDasharray="2.5 2"
                />
                <ellipse
                  cx={170}
                  cy={61}
                  rx={10}
                  ry={2.8}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth={1.1}
                  strokeDasharray="2.5 2"
                />
              </g>
            )}

            {isFerrite && (
              <g>
                <rect
                  x={30}
                  y={28}
                  width={200}
                  height={54}
                  rx={4}
                  fill="#1f2937"
                  stroke="#64748b"
                  strokeWidth={1.2}
                />
                {/* Spinel ceramic grains with resistive boundaries */}
                {[
                  [56, 42],
                  [90, 42],
                  [126, 42],
                  [162, 42],
                  [198, 42],
                  [72, 66],
                  [108, 66],
                  [144, 66],
                  [180, 66],
                ].map(([gx, gy], idx) => (
                  <polygon
                    key={idx}
                    points={`${gx - 12},${gy} ${gx - 5},${gy - 9} ${gx + 9},${gy - 8} ${gx + 13},${gy + 3} ${gx + 4},${gy + 10} ${gx - 9},${gy + 8}`}
                    fill="#374151"
                    stroke="#94a3b8"
                    strokeWidth={0.7}
                  />
                ))}
              </g>
            )}

            {!isSteel && !isFerrite && (
              <rect
                x={30}
                y={28}
                width={200}
                height={54}
                rx={4}
                fill="none"
                stroke="#334155"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
            )}

            {/* Magnetic flux lines */}
            {(isFerrite
              ? [38, 47, 55, 63, 72]
              : isSteel
                ? [37, 50, 60, 73]
                : [44, 55, 66]
            ).map((fy, i) => (
              <g key={i}>
                <line
                  x1={16}
                  y1={fy}
                  x2={242}
                  y2={fy}
                  stroke={isFerrite ? '#2dd4bf' : isSteel ? '#38bdf8' : '#64748b'}
                  strokeWidth={isFerrite ? 1.8 : isSteel ? 1.5 : 1.1}
                  opacity={0.9}
                  className={isFerrite || isSteel ? 'trace-glow' : undefined}
                />
                <polygon
                  points={`244,${fy} 237,${fy - 2.6} 237,${fy + 2.6}`}
                  fill={isFerrite ? '#2dd4bf' : isSteel ? '#38bdf8' : '#64748b'}
                />
              </g>
            ))}

            <text
              x={130}
              y={106}
              textAnchor="middle"
              fontSize={8.5}
              fill="#cbd5e1"
              fontFamily="JetBrains Mono, monospace"
            >
              {isSteel
                ? 'Fe-3%Si laminations limit eddy loops'
                : isFerrite
                  ? 'High-R ceramic grain boundaries block eddy I'
                  : 'Vacuum/Air flux (B = μ0·n·I)'}
            </text>
          </svg>
        </div>
      );
    }

    // 2. Capacitors (Electrolytic Al2O3 vs Non-polar Polypropylene)
    if (materialId === 'anodized_al_oxide' || materialId === 'polypropylene_film') {
      const isPolar = materialId === 'anodized_al_oxide';
      return (
        <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-extrabold text-teal-700 dark:text-teal-300">
              شماتیک لایه دی‌الکتریک
            </span>
            <span className="mono-ltr text-[var(--fg-muted)] font-bold">
              {isPolar ? 'Al | Al₂O₃ | Electrolyte' : 'Al | (C₃H₆)ₙ | Al'}
            </span>
          </div>
          <svg
            viewBox="0 0 260 110"
            className="w-full h-[106px] rounded-md border border-[#22304a]"
            style={{ background: DIAGRAM_BG }}
            role="img"
            aria-label="شماتیک دی‌الکتریک خازن"
          >
            {/* Left Electrode (+) */}
            <rect x={24} y={16} width={36} height={72} fill="#64748b" rx={2} />
            <text x={42} y={55} textAnchor="middle" fontSize={10} fill="#f8fafc" fontWeight="bold">
              {isPolar ? 'Al (+)' : 'Al'}
            </text>

            {isPolar ? (
              <>
                {/* Etched / oxide barrier Al2O3 */}
                <path
                  d="M 60 16 L 76 16 L 72 28 L 78 40 L 72 52 L 78 64 L 72 76 L 76 88 L 60 88 Z"
                  fill="#fbbf24"
                  opacity={0.9}
                />
                {/* Liquid electrolyte */}
                <rect x={78} y={16} width={120} height={72} fill="#0f766e" opacity={0.35} />
                {[95, 125, 155, 178].map((ix, idx) => (
                  <g key={idx}>
                    <circle cx={ix} cy={34 + (idx % 2) * 26} r={5} fill="#2dd4bf" opacity={0.8} />
                    <text
                      x={ix}
                      y={37 + (idx % 2) * 26}
                      textAnchor="middle"
                      fontSize={8}
                      fill="#042f2e"
                      fontWeight="bold"
                    >
                      −
                    </text>
                  </g>
                ))}
                <rect x={198} y={16} width={36} height={72} fill="#475569" rx={2} />
                <text x={216} y={55} textAnchor="middle" fontSize={10} fill="#f8fafc" fontWeight="bold">
                  Cathode (−)
                </text>
                <text
                  x={130}
                  y={103}
                  textAnchor="middle"
                  fontSize={8.5}
                  fill="#fcd34d"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Al₂O₃ oxide barrier requires + bias on Anode
                </text>
              </>
            ) : (
              <>
                {/* Symmetric polymer chains */}
                <rect x={60} y={16} width={138} height={72} fill="#1e293b" />
                {[30, 48, 66].map((py) => (
                  <path
                    key={py}
                    d={`M 70 ${py} Q 95 ${py - 7}, 120 ${py} T 170 ${py} T 190 ${py}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={1.6}
                  />
                ))}
                <rect x={198} y={16} width={36} height={72} fill="#64748b" rx={2} />
                <text x={216} y={55} textAnchor="middle" fontSize={10} fill="#f8fafc" fontWeight="bold">
                  Al
                </text>
                <text
                  x={130}
                  y={103}
                  textAnchor="middle"
                  fontSize={8.5}
                  fill="#bae6fd"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Symmetric non-polar film (AC &amp; RF safe)
                </text>
              </>
            )}
          </svg>
        </div>
      );
    }

    // 3. Conductors & Alloys (Copper, Tungsten filament, Manganin, Nichrome, Carbon)
    const isAlloy = materialId === 'manganin' || materialId === 'nichrome';
    const isTungsten = materialId === 'tungsten';
    const latticeRows = [30, 54, 78];
    const latticeCols = [34, 68, 102, 136, 170, 204, 232];

    const atomFill = isTungsten
      ? lampGlow > 0.35
        ? '#f59e0b'
        : '#94a3b8'
      : materialId === 'carbon_film'
        ? '#64748b'
        : '#d97706';

    return (
      <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] p-2 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-extrabold text-teal-700 dark:text-teal-300">
            مدل میکروسکوپی شبکه و پراکندگی الکترون
          </span>
          <span className="mono-ltr text-[var(--fg-muted)] font-bold">
            {isAlloy ? 'ρ = ρ_R + ρ_L(T)' : `T = ${Math.round(tempK)} K`}
          </span>
        </div>
        <svg
          viewBox="0 0 260 110"
          className="w-full h-[106px] rounded-md border border-[#22304a]"
          style={{ background: DIAGRAM_BG }}
          role="img"
          aria-label="مدل پراکندگی الکترون در شبکه بلوری"
        >
          {/* Phonon thermal vibration halos */}
          {latticeRows.map((ry, rIdx) =>
            latticeCols.map((cx, cIdx) => {
              const isSolute =
                isAlloy &&
                ((rIdx === 0 && cIdx === 2) ||
                  (rIdx === 1 && cIdx === 4) ||
                  (rIdx === 2 && cIdx === 1) ||
                  (rIdx === 1 && cIdx === 1));
              const ox = isTungsten ? ((rIdx + cIdx) % 2 === 0 ? jitterPx : -jitterPx) * 0.45 : 0;
              return (
                <g key={`${rIdx}-${cIdx}`}>
                  {/* Vibration amplitude ring */}
                  <circle
                    cx={cx + ox}
                    cy={ry}
                    r={6 + jitterPx * 1.4}
                    fill="none"
                    stroke={isTungsten && lampGlow > 0.2 ? '#fb923c' : '#334155'}
                    strokeWidth={0.8}
                    strokeDasharray="2 2"
                    opacity={0.75}
                  />
                  {/* Lattice ion or solute impurity */}
                  <circle
                    cx={cx + ox}
                    cy={ry}
                    r={isSolute ? 6.8 : 5.2}
                    fill={isSolute ? '#2dd4bf' : atomFill}
                    stroke="#0f172a"
                    strokeWidth={1}
                  />
                </g>
              );
            })
          )}

          {/* Electron scattering path */}
          <path
            d={
              isAlloy || (isTungsten && phononIntensity > 0.35)
                ? 'M 14 42 L 62 42 L 96 63 L 136 44 L 166 65 L 208 40 L 246 42'
                : 'M 14 42 L 100 42 L 132 45 L 246 42'
            }
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.8}
            strokeDasharray="4 3"
            className="animate-electron trace-glow"
          />
          <circle cx={198} cy={42} r={3.5} fill="#38bdf8" />
          <text x={198} y={34} textAnchor="middle" fontSize={8} fill="#7dd3fc" fontWeight="bold">
            e⁻
          </text>

          <text
            x={130}
            y={103}
            textAnchor="middle"
            fontSize={8.5}
            fill="#cbd5e1"
            fontFamily="JetBrains Mono, monospace"
          >
            {isAlloy
              ? 'Solute atoms dominate ρ_R → TCR ≈ 0'
              : isTungsten
                ? `Phonon scattering ∝ T^1.2 (${Math.round(tempK)} K)`
                : 'Clean FCC lattice → low ρ, +0.39%/K TCR'}
          </text>
        </svg>
      </div>
    );
  }
);
