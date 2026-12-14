import React from 'react';
import { Layers, Thermometer, Cpu, Flame, Info } from 'lucide-react';
import {
  BenchState, BridgeAlloyType, CircuitSolution, CoreMaterialType, PlacedComponent,
} from '../../engine/types';
import { getStripKey } from '../../engine/breadboard';
import { cAbs } from '../../engine/complex';
import { getMaterialForComponent } from '../../materials/materialsData';
import { getCoreProperties, solveTungstenLampTempAndRes } from '../../engine/mna';
import { MicrostructureDiagram } from './MicrostructureDiagram';
import { formatFaNumber } from '../../utils/format';

interface MaterialInspectorProps {
  expId: string;
  components: PlacedComponent[];
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  bench: BenchState;
  onChangeBench: (updater: (prev: BenchState) => BenchState) => void;
  solution: CircuitSolution;
}

const CONDUCTOR_SAMPLES = [
  { name: 'مس آنیل‌شده (Cu)', rho: 1.68e-8, color: 'text-amber-600 dark:text-amber-300' },
  { name: 'آلومینیوم (Al)', rho: 2.65e-8, color: 'text-sky-600 dark:text-sky-300' },
  { name: 'نیکروم (NiCr)', rho: 1.1e-6, color: 'text-rose-600 dark:text-rose-300' },
];

export const MaterialInspector: React.FC<MaterialInspectorProps> = React.memo(
  ({ expId, components, selectedComponentId, onSelectComponent, bench, onChangeBench, solution }) => {
    const inspectable = components.filter((c) => c.kind !== 'switch_spdt');
    const activeComp =
      inspectable.find((c) => c.id === selectedComponentId) ?? inspectable[0] ?? null;
    if (!activeComp) return null;

    const coreMat: CoreMaterialType = bench.coreMaterial ?? 'air';
    const bridgeAlloy: BridgeAlloyType = bench.bridgeAlloy ?? 'manganin';
    const ambientTemp = bench.ambientTempC ?? 20;
    const material = getMaterialForComponent(activeComp.kind, activeComp.id, expId, coreMat, bridgeAlloy);

    const n0 = solution.stripToNode.get(getStripKey(activeComp.pins[0])) ?? 0;
    const n1 = solution.stripToNode.get(getStripKey(activeComp.pins[1])) ?? 0;
    const vDc = Math.abs(
      (solution.nodeVoltagesDC.get(n0) ?? 0) - (solution.nodeVoltagesDC.get(n1) ?? 0)
    );
    const vAcRms =
      cAbs({
        re: (solution.nodeVoltagesAC.get(n0)?.re ?? 0) - (solution.nodeVoltagesAC.get(n1)?.re ?? 0),
        im: (solution.nodeVoltagesAC.get(n0)?.im ?? 0) - (solution.nodeVoltagesAC.get(n1)?.im ?? 0),
      }) / Math.SQRT2;
    const vEff = Math.hypot(vDc, vAcRms);
    const iDc = Math.abs(solution.branchCurrentsDC.get(activeComp.id) ?? 0);
    const iAcRms =
      cAbs(solution.branchCurrentsAC.get(activeComp.id) ?? { re: 0, im: 0 }) / Math.SQRT2;
    const iEff = Math.hypot(iDc, iAcRms);
    const powerMw = vEff * iEff * 1000;
    const lampGlowVal = solution.lampGlow.get(activeComp.id) ?? 0;
    const coldRes = activeComp.meta?.coldResistance ?? 22;
    const lampState =
      activeComp.kind === 'lamp' ? solveTungstenLampTempAndRes(vEff, coldRes) : null;
    const rDynamic = iEff > 1e-4 ? vEff / iEff : (lampState?.resistance ?? activeComp.value);
    const estTempK = lampState ? lampState.tempK : 293.15 + Math.min(85, powerMw * 0.08);

    const showConductorLab = expId === 'exp-01';
    const showTungstenRatio = expId === 'exp-02' && activeComp.kind === 'lamp';
    const showBridgeControls = expId === 'exp-04';
    const showCoreControls = expId === 'exp-08' || expId === 'exp-09';

    let rlcMetrics: { f0Hz: number; qFactor: number; bwHz: number; lEffMh: number } | null = null;
    if (expId === 'exp-08') {
      const lComp = components.find((c) => c.kind === 'inductor');
      const cComp = components.find((c) => c.kind === 'capacitor');
      const rComp = components.find((c) => c.kind === 'resistor');
      if (lComp && cComp && rComp) {
        const { muFactor, coreLossOhm } = getCoreProperties(coreMat);
        const lEff = lComp.value * muFactor;
        const rTot = rComp.value + coreLossOhm;
        const f0Hz = 1 / (2 * Math.PI * Math.sqrt(lEff * cComp.value));
        const qFactor = (1 / rTot) * Math.sqrt(lEff / cComp.value);
        rlcMetrics = { f0Hz, qFactor, bwHz: f0Hz / Math.max(0.01, qFactor), lEffMh: lEff * 1000 };
      }
    }

    const modelNote =
      activeComp.kind === 'lamp'
        ? 'مدل فیزیکی MNA: تعادل انرژی استفان-بولتزمن و رسانش خطی P = k_rad(T⁴−T₀⁴) + k_cond(T−T₀) با R(T) = R₀(T/T₀)^¹·².'
        : showCoreControls
        ? 'مدل تحلیلی + MNA: نفوذپذیری خطی مؤثر (μr_eff) و مقاومت تلفات گردابی/هیسترزیس معادل (بدون حلقه غیرخطی اشباع B-H).'
        : showBridgeControls
        ? 'مدل فیزیکی MNA: قانون ماتیسن خطی R(T) = R20[1 + α(T - 20)] در بازه ۲۰ تا ۹۰ درجه سانتی‌گراد.'
        : 'مدل دقیق MNA: محاسبه لحظه‌ای ولتاژ، جریان و توان گرمایی ژول (P = V·I).';

    return (
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[var(--ink-border)]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold leading-tight">بازرس مهندسی مواد و متالورژی قطعه</h3>
              <p className="text-[10px] text-[var(--fg-muted)] leading-tight">
                فیزیک الکتریکی ← رفتار مداری ← ریزساختار ماده ← کاربرد متالورژیکی
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {inspectable.map((comp) => {
              const selected = comp.id === activeComp.id;
              return (
                <button key={comp.id} type="button" onClick={() => onSelectComponent(comp.id)}
                  className={`studio-btn px-2.5 py-1 text-[11px] font-bold ${
                    selected ? 'bg-teal-600 text-white border-teal-700' : 'bg-[var(--bg-muted)] text-[var(--fg-primary)]'
                  }`}>
                  {comp.label}
                </button>
              );
            })}
          </div>
        </div>

        {(showBridgeControls || showCoreControls || showConductorLab || showTungstenRatio) && (
          <div className="rounded-lg bg-teal-500/8 border border-teal-500/30 p-2.5 flex flex-wrap items-center justify-between gap-3">
            {showConductorLab && (
              <div className="w-full flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-extrabold text-teal-700 dark:text-teal-200">
                    مقایسه‌گر متالورژیکی سیم رابط (طول ۱ متر، قطر ۰٫۵ mm در جریان زنده مدار{' '}
                    <span className="mono-ltr">{(iEff * 1000).toFixed(1)} mA</span>):
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  {CONDUCTOR_SAMPLES.map((cond) => {
                    const area = Math.PI * Math.pow(0.00025, 2);
                    const r1m = (cond.rho * 1.0) / area;
                    const vDropMv = iEff * r1m * 1000;
                    return (
                      <div key={cond.name}
                        className="rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)] px-2.5 py-1.5 flex items-center justify-between gap-2">
                        <div>
                          <div className={`font-extrabold ${cond.color}`}>{cond.name}</div>
                          <div className="mono-ltr text-[10px] text-[var(--fg-muted)]">R(1m) = {r1m.toFixed(3)} Ω</div>
                        </div>
                        <div className="text-end">
                          <div className="text-[10px] text-[var(--fg-muted)]">افت ولتاژ ۱m</div>
                          <div className="mono-ltr font-bold">{vDropMv.toFixed(2)} mV</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {showTungstenRatio && (
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-extrabold text-amber-600 dark:text-amber-300">
                  تحلیل قانون ماتیسن روی رشته تنگستن (پراکندگی الکترون-فونون):
                </span>
                <div className="flex flex-wrap items-center gap-2 mono-ltr font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)]">
                    R_cold(20°C): {(activeComp.meta?.coldResistance ?? 22).toFixed(1)} Ω
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)]">
                    R(T): {rDynamic.toFixed(1)} Ω
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-200 border border-amber-500/40">
                    ρ(T)/ρ₀ = {(rDynamic / (activeComp.meta?.coldResistance ?? 22)).toFixed(2)}×
                  </span>
                </div>
              </div>
            )}
            {showBridgeControls && (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-200">
                    جنس سیم بازوی متغیر (R3):
                  </span>
                  <div className="flex rounded-md border border-[var(--ink-border)] bg-[var(--bg-surface)] p-0.5">
                    <button type="button" onClick={() => onChangeBench((b) => ({ ...b, bridgeAlloy: 'manganin' }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        bridgeAlloy === 'manganin' ? 'bg-teal-600 text-white' : 'text-[var(--fg-muted)]'
                      }`}>
                      منگنین (α ≈ 0)
                    </button>
                    <button type="button" onClick={() => onChangeBench((b) => ({ ...b, bridgeAlloy: 'copper' }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                        bridgeAlloy === 'copper' ? 'bg-amber-600 text-white' : 'text-[var(--fg-muted)]'
                      }`}>
                      مس خالص (α = +0.0039)
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-[210px] max-w-xs">
                  <Thermometer className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="text-[11px] font-bold shrink-0">دمای محیط:</span>
                  <input type="range" min={20} max={90} step={5} value={ambientTemp}
                    onChange={(e) => onChangeBench((b) => ({ ...b, ambientTempC: Number(e.target.value) }))}
                    className="flex-1 accent-teal-600 cursor-pointer" />
                  <span className="mono-ltr text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)]">
                    {ambientTemp}°C
                  </span>
                </div>
              </>
            )}
            {showCoreControls && (
              <div className="flex flex-col gap-2 w-full">
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <span className="text-[11px] font-extrabold text-teal-700 dark:text-teal-200 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4" />
                    انتخاب جنس هسته مغناطیسی سیم‌پیچ:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'air', label: 'هسته هوا (μr = 1)' },
                        { id: 'silicon_steel', label: 'فولاد سیلیکونی ورقه‌ورقه (Fe-3%Si)' },
                        { id: 'ferrite', label: 'فریت نرم فرکانس بالا (Mn-Zn)' },
                      ] as const
                    ).map((opt) => (
                      <button key={opt.id} type="button"
                        onClick={() => onChangeBench((b) => ({ ...b, coreMaterial: opt.id }))}
                        className={`studio-btn px-2.5 py-1 text-[11px] font-bold ${
                          coreMat === opt.id ? 'bg-teal-600 text-white border-teal-700' : 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                        }`}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                {rlcMetrics && (
                  <div className="flex flex-wrap items-center gap-2 text-[10px] mono-ltr font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)]">
                      L_eff = {rlcMetrics.lEffMh.toFixed(1)} mH
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-700 dark:text-teal-200 border border-teal-500/35">
                      f₀ = {(rlcMetrics.f0Hz / 1000).toFixed(2)} kHz
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-200 border border-sky-500/35">
                      Q = {rlcMetrics.qFactor.toFixed(2)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--ink-border)]">
                      Δf = {(rlcMetrics.bwHz / 1000).toFixed(2)} kHz
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 text-xs items-stretch">
          <div className="lg:col-span-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] p-2.5 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[11px] text-[var(--fg-primary)]">{material.nameFa}</span>
              <span className="mono-ltr text-[9.5px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--bg-muted)] border border-[var(--ink-border)]">
                {material.alloyFormula}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10.5px]">
              <div className="p-1.5 rounded-md bg-[var(--bg-muted)]/55 border border-[var(--ink-border)]">
                <div className="text-[9.5px] text-[var(--fg-muted)]">ولتاژ دو سر قطعه</div>
                <div className="mono-ltr font-bold text-sky-600 dark:text-sky-400">{vEff.toFixed(2)} V</div>
              </div>
              <div className="p-1.5 rounded-md bg-[var(--bg-muted)]/55 border border-[var(--ink-border)]">
                <div className="text-[9.5px] text-[var(--fg-muted)]">جریان عبوری</div>
                <div className="mono-ltr font-bold text-amber-600 dark:text-amber-400">{(iEff * 1000).toFixed(2)} mA</div>
              </div>
              <div className="p-1.5 rounded-md bg-[var(--bg-muted)]/55 border border-[var(--ink-border)]">
                <div className="text-[9.5px] text-[var(--fg-muted)]">توان تلف‌شده (ژول)</div>
                <div className="mono-ltr font-bold text-emerald-600 dark:text-emerald-400">{powerMw.toFixed(1)} mW</div>
              </div>
              <div className="p-1.5 rounded-md bg-[var(--bg-muted)]/55 border border-[var(--ink-border)]">
                <div className="text-[9.5px] text-[var(--fg-muted)] flex items-center gap-1">
                  <Flame className="w-3 h-3 text-orange-500" />
                  دمای تخمینی
                </div>
                <div className="fa-nums font-bold text-orange-600 dark:text-orange-400">
                  {formatFaNumber(estTempK, 0)} <span className="mono-ltr">K</span>
                </div>
              </div>
            </div>
            <div className="space-y-0.5 text-[10px] text-[var(--fg-muted)] pt-1 border-t border-[var(--ink-border)]">
              {material.resistivityOhmM && (
                <div className="flex justify-between gap-1">
                  <span>مقاومت ویژه (ρ):</span>
                  <span className="mono-ltr font-bold text-[var(--fg-primary)]">{material.resistivityOhmM}</span>
                </div>
              )}
              {material.tempCoeffPerK && (
                <div className="flex justify-between gap-1">
                  <span>ضریب دمایی (α):</span>
                  <span className="mono-ltr font-bold text-[var(--fg-primary)]">{material.tempCoeffPerK}</span>
                </div>
              )}
              {material.permeabilityOrDielectric && (
                <div className="flex justify-between gap-1">
                  <span>ثابت ماده:</span>
                  <span className="mono-ltr font-bold text-[var(--fg-primary)]">{material.permeabilityOrDielectric}</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col justify-between">
            <MicrostructureDiagram materialId={material.id} tempK={estTempK} lampGlow={lampGlowVal} />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 text-[10.5px] leading-relaxed">
              <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] border-t-2 border-t-teal-500 flex flex-col gap-1">
                <span className="font-extrabold text-teal-700 dark:text-teal-300">۱. ریزساختار و ترکیب</span>
                <p className="text-[var(--fg-primary)] m-0">{material.microstructureNote}</p>
              </div>
              <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] border-t-2 border-t-sky-500 flex flex-col gap-1">
                <span className="font-extrabold text-sky-700 dark:text-sky-300">۲. رفتار الکتریکی</span>
                <p className="text-[var(--fg-primary)] m-0">{material.electricalBehavior}</p>
              </div>
              <div className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--ink-border)] border-t-2 border-t-amber-500 flex flex-col gap-1">
                <span className="font-extrabold text-amber-700 dark:text-amber-300">۳. کاربرد متالورژیکی</span>
                <p className="text-[var(--fg-primary)] m-0">{material.metallurgicalApp}</p>
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-md bg-[var(--bg-muted)]/55 border border-[var(--ink-border)] text-[10px] text-[var(--fg-muted)] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{modelNote}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
