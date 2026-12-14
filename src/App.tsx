import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Sliders, Zap, Play, Pause, RotateCcw, CircuitBoard, Cable } from 'lucide-react';
import { EXPERIMENTS, getExperimentById } from './experiments';
import { ReportRow } from './experiments/types';
import {
  ALL_BREADBOARD_PINS,
  BB_HEIGHT,
  BB_WIDTH,
  isWireMatchingStep,
} from './engine/breadboard';
import { solveCircuit, TransientCapacitorState } from './engine/mna';
import {
  BenchState,
  CircuitSolution,
  PlacedComponent,
  PinId,
  Wire,
  WireColor,
} from './engine/types';
import { HeaderBar, LearningMode } from './components/layout/HeaderBar';
import { BreadboardSVG } from './components/workbench/BreadboardSVG';
import { buildWireCurvePath, WireOverlay } from './components/workbench/WireOverlay';
import { BreadboardWorkflowBar } from './components/workbench/BreadboardWorkflowBar';
import { WorkbenchDock } from './components/workbench/WorkbenchDock';
import { PowerSupplyPanel } from './components/instruments/PowerSupplyPanel';
import { MultimeterPanel } from './components/instruments/MultimeterPanel';
import { formatFaNumber, toPersianDigits } from './utils/format';

const FunctionGeneratorPanel = lazy(() =>
  import('./components/instruments/FunctionGeneratorPanel').then((m) => ({
    default: m.FunctionGeneratorPanel,
  }))
);
const OscilloscopePanel = lazy(() =>
  import('./components/instruments/OscilloscopePanel').then((m) => ({
    default: m.OscilloscopePanel,
  }))
);
const SolenoidRigPanel = lazy(() =>
  import('./components/instruments/SolenoidRigPanel').then((m) => ({
    default: m.SolenoidRigPanel,
  }))
);
const TheoryDrawer = lazy(() =>
  import('./components/layout/TheoryDrawer').then((m) => ({ default: m.TheoryDrawer }))
);
const ExperimentCatalogModal = lazy(() =>
  import('./components/layout/ExperimentCatalogModal').then((m) => ({
    default: m.ExperimentCatalogModal,
  }))
);
const LabReportModal = lazy(() =>
  import('./components/report/LabReportModal').then((m) => ({ default: m.LabReportModal }))
);

interface TransientSimRecord {
  state: TransientCapacitorState;
  history: number[];
  elapsedSec: number;
  lastSolution: CircuitSolution | null;
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [activeExpId, setActiveExpId] = useState<string>(EXPERIMENTS[0].id);
  const experiment = useMemo(() => getExperimentById(activeExpId), [activeExpId]);
  const [mode, setMode] = useState<LearningMode>('guided');
  const [showCurrentFlow, setShowCurrentFlow] = useState<boolean>(true);
  const [wires, setWires] = useState<Wire[]>([]);
  const [components, setComponents] = useState<PlacedComponent[]>(
    () => structuredClone(experiment.initialComponents)
  );
  const [bench, setBench] = useState<BenchState>(
    () => structuredClone(experiment.defaultBench)
  );
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    () => experiment.initialComponents[0]?.id ?? null
  );
  const [activeWireColor, setActiveWireColor] = useState<WireColor>('red');
  const [pendingFromPin, setPendingFromPin] = useState<PinId | null>(null);
  const [hoveredWire, setHoveredWire] = useState<Wire | null>(null);
  const [guidanceFeedback, setGuidanceFeedback] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'steps' | 'theory'>('steps');
  const [reportRowsByExp, setReportRowsByExp] = useState<Record<string, ReportRow[]>>({});
  const [isReportOpen, setIsReportOpen] = useState(false);

  const [transientSim, setTransientSim] = useState<TransientSimRecord>(() => ({
    state: { capVoltages: new Map([['c1', 0]]) },
    history: new Array(200).fill(0),
    elapsedSec: 0,
    lastSolution: null,
  }));
  const [transientRunning, setTransientRunning] = useState(true);

  const benchRef = useRef<HTMLDivElement | null>(null);
  const breadboardSvgRef = useRef<SVGSVGElement | null>(null);
  const rackRef = useRef<HTMLDivElement | null>(null);
  const previewPathRef = useRef<SVGPathElement | null>(null);
  const rafMoveRef = useRef<number | null>(null);
  const [pinPositions, setPinPositions] = useState<Map<PinId, { x: number; y: number }>>(
    () => new Map()
  );

  const recomputePinPositions = useCallback(() => {
    const container = benchRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const next = new Map<PinId, { x: number; y: number }>();
    container.querySelectorAll('[data-pin-id]').forEach((el) => {
      const id = el.getAttribute('data-pin-id');
      if (!id) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      next.set(id, {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
      });
    });
    const svgEl = breadboardSvgRef.current;
    if (svgEl) {
      const sRect = svgEl.getBoundingClientRect();
      if (sRect.width > 0 && sRect.height > 0) {
        const offsetX = sRect.left - cRect.left;
        const offsetY = sRect.top - cRect.top;
        const scaleX = sRect.width / BB_WIDTH;
        const scaleY = sRect.height / BB_HEIGHT;
        for (const p of ALL_BREADBOARD_PINS) {
          next.set(p.id, {
            x: offsetX + p.x * scaleX,
            y: offsetY + p.y * scaleY,
          });
        }
      }
    }
    setPinPositions(next);
  }, []);

  useLayoutEffect(() => {
    recomputePinPositions();
    const ro = new ResizeObserver(() => recomputePinPositions());
    if (benchRef.current) ro.observe(benchRef.current);
    if (breadboardSvgRef.current) ro.observe(breadboardSvgRef.current);
    const mo = new MutationObserver(() => recomputePinPositions());
    if (rackRef.current) {
      mo.observe(rackRef.current, { childList: true, subtree: true });
    }
    window.addEventListener('resize', recomputePinPositions);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', recomputePinPositions);
    };
  }, [recomputePinPositions, activeExpId, components, mode, guidanceFeedback, selectedComponentId]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (catalogOpen) { setCatalogOpen(false); return; }
      if (drawerOpen) { setDrawerOpen(false); return; }
      if (isReportOpen) { setIsReportOpen(false); return; }
      if (pendingFromPin) { setPendingFromPin(null); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catalogOpen, drawerOpen, isReportOpen, pendingFromPin]);

  useEffect(() => {
    return () => {
      if (rafMoveRef.current !== null) cancelAnimationFrame(rafMoveRef.current);
    };
  }, []);

  const handleSelectExperiment = useCallback((id: string) => {
    const nextExp = getExperimentById(id);
    setActiveExpId(id);
    setWires([]);
    setComponents(structuredClone(nextExp.initialComponents));
    setBench(structuredClone(nextExp.defaultBench));
    setSelectedComponentId(nextExp.initialComponents[0]?.id ?? null);
    setPendingFromPin(null);
    setGuidanceFeedback(null);
    setTransientSim({
      state: { capVoltages: new Map([['c1', 0]]) },
      history: new Array(200).fill(0),
      elapsedSec: 0,
      lastSolution: null,
    });
    setTransientRunning(true);
  }, []);

  useEffect(() => {
    if (experiment.category !== 'Transient' || !transientRunning) return;
    const timeSpan = Math.max(0.2, bench.osc.timeDiv * 10);
    const dt = Math.max(0.02, Math.min(0.1, timeSpan / 200));
    const intervalMs = Math.round(dt * 1000);
    const timer = window.setInterval(() => {
      setTransientSim((prev) => {
        const nextHistory = [...prev.history];
        const res = solveCircuit(wires, components, bench, {
          transientState: prev.state,
          transientHistory: { ch1: nextHistory, timeSpan },
          dt,
        });
        const vCap = res.nextTransientState.capVoltages.get('c1') ?? 0;
        const updatedHistory = [...nextHistory.slice(1), vCap];
        res.solution.oscWaveforms.ch1 = updatedHistory;
        return {
          state: res.nextTransientState,
          history: updatedHistory,
          elapsedSec: prev.elapsedSec + dt,
          lastSolution: res.solution,
        };
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [experiment.category, transientRunning, wires, components, bench]);

  const staticSolution = useMemo(() => {
    if (experiment.category === 'Transient' && transientRunning && transientSim.lastSolution) {
      return transientSim.lastSolution;
    }
    return solveCircuit(wires, components, bench, {
      transientState: experiment.category === 'Transient' ? transientSim.state : undefined,
      transientHistory:
        experiment.category === 'Transient'
          ? { ch1: transientSim.history, timeSpan: bench.osc.timeDiv * 10 }
          : undefined,
      dt: 0,
    }).solution;
  }, [experiment.category, transientRunning, transientSim, wires, components, bench]);

  const solution = staticSolution;

  useEffect(() => {
    if (
      !bench.dmm.fuseBlown &&
      bench.dmm.dial === 'MA' &&
      solution.dmmReading.isOverload &&
      solution.faults.some((f) => f.id === 'dmm-ammeter-overload')
    ) {
      setBench((prev) => ({ ...prev, dmm: { ...prev.dmm, fuseBlown: true } }));
    }
  }, [bench.dmm.dial, bench.dmm.fuseBlown, solution.dmmReading.isOverload, solution.faults]);

  const { completedStepIds, currentStepIndex, activeStep } = useMemo(() => {
    const completed = new Set<string>();
    const usedWireIds = new Set<string>();
    for (const step of experiment.guidedSteps) {
      const match = wires.find(
        (w) =>
          !usedWireIds.has(w.id) &&
          isWireMatchingStep(w, step.fromPin, step.toPin, components, wires)
      );
      if (match) {
        completed.add(step.id);
        usedWireIds.add(match.id);
      }
    }
    let firstIncomplete = experiment.guidedSteps.findIndex((s) => !completed.has(s.id));
    if (firstIncomplete === -1) firstIncomplete = experiment.guidedSteps.length;
    return {
      completedStepIds: completed,
      currentStepIndex: firstIncomplete,
      activeStep:
        firstIncomplete < experiment.guidedSteps.length
          ? experiment.guidedSteps[firstIncomplete]
          : null,
    };
  }, [experiment.guidedSteps, wires, components]);

  useEffect(() => {
    if (mode === 'guided' && activeStep) setActiveWireColor(activeStep.recommendedColor);
  }, [mode, activeStep?.id]);

  const handlePinClick = useCallback(
    (pinId: PinId) => {
      setGuidanceFeedback(null);
      if (!pendingFromPin) { setPendingFromPin(pinId); return; }
      if (pendingFromPin === pinId) { setPendingFromPin(null); return; }
      const candidateWire: Wire = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        from: pendingFromPin,
        to: pinId,
        color: activeWireColor,
      };
      if (mode === 'guided' && activeStep) {
        const matches = isWireMatchingStep(
          candidateWire, activeStep.fromPin, activeStep.toPin, components, wires
        );
        if (!matches) {
          setGuidanceFeedback(
            `در حالت «آموزش گام‌به‌گام» ابتدا اتصال گام ${formatFaNumber(
              currentStepIndex + 1, 0
            )} (${activeStep.title}) را بین نقاط چشمک‌زن زرد و سبز برقرار کنید، یا به «تمرین آزاد» بروید.`
          );
          setPendingFromPin(null);
          return;
        }
      }
      setWires((prev) => [...prev, candidateWire]);
      setPendingFromPin(null);
    },
    [pendingFromPin, activeWireColor, mode, activeStep, components, wires, currentStepIndex]
  );

  const handleMouseMoveBench = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!pendingFromPin || !benchRef.current || !previewPathRef.current) return;
      const fromPos = pinPositions.get(pendingFromPin);
      if (!fromPos) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (rafMoveRef.current !== null) return;
      rafMoveRef.current = requestAnimationFrame(() => {
        rafMoveRef.current = null;
        if (!benchRef.current || !previewPathRef.current) return;
        const r = benchRef.current.getBoundingClientRect();
        const cursor = { x: clientX - r.left, y: clientY - r.top };
        previewPathRef.current.setAttribute('d', buildWireCurvePath(fromPos, cursor, 0));
      });
    },
    [pendingFromPin, pinPositions]
  );

  const handleToggleSwitch = useCallback((compId: string) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== compId || c.kind !== 'switch_spdt') return c;
        const nextPos = (c.meta?.switchPos ?? 'a') === 'a' ? 'b' : 'a';
        return { ...c, meta: { ...c.meta, switchPos: nextPos } };
      })
    );
    setTransientSim((prev) => ({ ...prev, elapsedSec: 0 }));
  }, []);

  const handleAdjustPot = useCallback((compId: string, newVal: number) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === compId ? { ...c, value: newVal } : c))
    );
  }, []);

  const handleRemoveWire = useCallback((wireId: string) => {
    setWires((prev) => prev.filter((w) => w.id !== wireId));
  }, []);

  const handleCaptureReportRow = useCallback(() => {
    const values = experiment.reportConfig.captureRow(
      bench, solution, components, transientSim.elapsedSec
    );
    const newRow: ReportRow = {
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      values,
    };
    setReportRowsByExp((prev) => ({
      ...prev,
      [experiment.id]: [...(prev[experiment.id] ?? []), newRow],
    }));
  }, [experiment, bench, solution, components, transientSim.elapsedSec]);

  const currentRows = reportRowsByExp[experiment.id] ?? [];
  const pots = components.filter((c) => c.kind === 'potentiometer');
  const spdtSwitch = components.find((c) => c.kind === 'switch_spdt');
  const highlightedFromPin = mode === 'guided' && activeStep ? activeStep.fromPin : null;
  const highlightedToPin = mode === 'guided' && activeStep ? activeStep.toPin : null;
  const isCircuitEnergized =
    solution.psuStatus.actualCurrent > 1e-4 ||
    (bench.fg.enabled && solution.oscWaveforms.ch1Vpp > 0.05);
  const activeInstCount =
    (experiment.instruments.psu ? 1 : 0) +
    (experiment.instruments.dmm ? 1 : 0) +
    (experiment.instruments.fg ? 1 : 0) +
    (experiment.instruments.osc ? 1 : 0);
  const isThreeInst = activeInstCount >= 3;
  const hasOscInTwoInst = !isThreeInst && experiment.instruments.osc;

  const instrumentPanels = (
    <>
      {experiment.instruments.psu && (
        <div
          className={`rise-in ${isThreeInst ? 'lg:col-span-4' : hasOscInTwoInst ? 'sm:col-span-5' : 'sm:col-span-1'}`}
          style={{ animationDelay: '90ms' }}
        >
          <PowerSupplyPanel
            psu={bench.psu}
            actualVoltage={solution.psuStatus.actualVoltage}
            actualCurrent={solution.psuStatus.actualCurrent}
            inCurrentLimit={solution.psuStatus.inCurrentLimit}
            showInternalResControl={experiment.id === 'exp-05'}
            onChange={(psu) => setBench((b) => ({ ...b, psu }))}
            pendingFromPin={pendingFromPin}
            highlightedFromPin={highlightedFromPin}
            highlightedToPin={highlightedToPin}
            onPinClick={handlePinClick}
          />
        </div>
      )}
      {experiment.instruments.dmm && (
        <div
          className={`rise-in ${isThreeInst ? 'lg:col-span-4' : hasOscInTwoInst ? 'sm:col-span-5' : 'sm:col-span-1'}`}
          style={{ animationDelay: '150ms' }}
        >
          <MultimeterPanel
            dmm={bench.dmm}
            reading={solution.dmmReading}
            onChange={(dmm) => setBench((b) => ({ ...b, dmm }))}
            pendingFromPin={pendingFromPin}
            highlightedFromPin={highlightedFromPin}
            highlightedToPin={highlightedToPin}
            onPinClick={handlePinClick}
          />
        </div>
      )}
      <Suspense fallback={null}>
        {experiment.instruments.fg && (
          <div
            className={`rise-in ${isThreeInst ? 'lg:col-span-4' : hasOscInTwoInst ? 'sm:col-span-5' : 'sm:col-span-1'}`}
            style={{ animationDelay: '210ms' }}
          >
            <FunctionGeneratorPanel
              fg={bench.fg}
              onChange={(fg) => setBench((b) => ({ ...b, fg }))}
              pendingFromPin={pendingFromPin}
              highlightedFromPin={highlightedFromPin}
              highlightedToPin={highlightedToPin}
              onPinClick={handlePinClick}
            />
          </div>
        )}
        {experiment.instruments.osc && (
          <div
            className={`rise-in ${isThreeInst ? 'lg:col-span-4' : 'sm:col-span-7'}`}
            style={{ animationDelay: '270ms' }}
          >
            <OscilloscopePanel
              osc={bench.osc}
              waveforms={solution.oscWaveforms}
              frequencyHz={bench.fg.frequency}
              onChange={(osc) => setBench((b) => ({ ...b, osc }))}
              pendingFromPin={pendingFromPin}
              highlightedFromPin={highlightedFromPin}
              highlightedToPin={highlightedToPin}
              onPinClick={handlePinClick}
            />
          </div>
        )}
      </Suspense>
    </>
  );

  const workflowControls = (
    <>
      <BreadboardWorkflowBar
        experiment={experiment}
        mode={mode}
        completedCount={completedStepIds.size}
        currentStepIndex={currentStepIndex}
        activeStep={activeStep}
        faults={solution.faults}
        guidanceFeedback={guidanceFeedback}
        onOpenChecklist={() => { setDrawerTab('steps'); setDrawerOpen(true); }}
        activeColor={activeWireColor}
        onSelectColor={setActiveWireColor}
        wireCount={wires.length}
        pendingFromPin={pendingFromPin}
        onCancelPending={() => setPendingFromPin(null)}
        onUndoWire={() => setWires((prev) => prev.slice(0, -1))}
        onClearWires={() => { setWires([]); setPendingFromPin(null); }}
        onLoadReference={() => {
          setWires(structuredClone(experiment.referenceWires));
          setPendingFromPin(null);
          setGuidanceFeedback(null);
        }}
      />
      {(pots.length > 0 || spdtSwitch || experiment.id === 'exp-02') && (
        <div className="chrome-shell px-3 py-2 flex flex-wrap items-center justify-between gap-2.5">
          {pots.map((pot) => (
            <div key={pot.id} className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[200px]">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                تنظیم {pot.label}:
              </span>
              <input
                type="range"
                min={pot.meta?.min ?? 10}
                max={pot.meta?.max ?? 2000}
                step={pot.meta?.step ?? 10}
                value={pot.value}
                onChange={(e) => handleAdjustPot(pot.id, Number(e.target.value))}
                className="flex-1 min-w-[100px] accent-teal-500 cursor-pointer"
              />
              <span className="mono-ltr text-xs font-extrabold px-2 py-0.5 rounded-md bg-[var(--bg-muted)] border border-[var(--ink-border)]">
                {pot.value} Ω
              </span>
            </div>
          ))}
          {spdtSwitch && (
            <div className="flex flex-wrap items-center gap-2 w-full justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[var(--accent-amber)]" />
                <button
                  type="button"
                  onClick={() => handleToggleSwitch(spdtSwitch.id)}
                  className={`studio-btn px-3 py-1 text-xs font-bold ${
                    (spdtSwitch.meta?.switchPos ?? 'a') === 'a'
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-amber-500 text-zinc-950 border-amber-600'
                  }`}
                >
                  {(spdtSwitch.meta?.switchPos ?? 'a') === 'a'
                    ? 'کلید: شارژ (Charge)'
                    : 'کلید: دشارژ (Discharge)'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mono-ltr text-xs font-bold px-2 py-1 rounded-md bg-[var(--bg-muted)] border border-[var(--ink-border)]">
                  t = {transientSim.elapsedSec.toFixed(1)} s | Vc ={' '}
                  {(transientSim.state.capVoltages.get('c1') ?? 0).toFixed(2)} V
                </span>
                <button
                  type="button"
                  onClick={() => setTransientRunning((r) => !r)}
                  className="studio-btn px-2 py-1 text-xs font-bold bg-[var(--bg-surface)] flex items-center gap-1"
                >
                  {transientRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {transientRunning ? 'توقف' : 'ادامه'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setTransientSim({
                      state: { capVoltages: new Map([['c1', 0]]) },
                      history: new Array(200).fill(0),
                      elapsedSec: 0,
                      lastSolution: null,
                    })
                  }
                  className="studio-btn px-2 py-1 text-xs font-bold bg-[var(--bg-surface)] flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  تخلیه فوری
                </button>
              </div>
            </div>
          )}
          {experiment.id === 'exp-02' && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs">
              <span className="text-[var(--fg-muted)] font-medium">
                مقایسه نمونه اهمی (کربنی) با رشته فلزی غیرخطی (تنگستن):
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComponentId('r1');
                    setWires([
                      { id: 'r-1', from: 'inst:psu_pos', to: 'bb:top+:2', color: 'red' },
                      { id: 'r-2', from: 'inst:psu_neg', to: 'bb:top-:2', color: 'black' },
                      { id: 'r-3', from: 'bb:top+:6', to: 'inst:dmm_ma', color: 'yellow' },
                      { id: 'r-4', from: 'inst:dmm_com', to: 'bb:a12', color: 'blue' },
                      { id: 'r-5', from: 'bb:a18', to: 'bb:top-:8', color: 'black' },
                    ]);
                  }}
                  className={`studio-btn px-2.5 py-1 font-bold ${
                    selectedComponentId === 'r1'
                      ? 'bg-teal-600 text-white border-teal-700'
                      : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  مقاومت ۳۳۰ اهم
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComponentId('lamp1');
                    setWires([
                      { id: 'l-1', from: 'inst:psu_pos', to: 'bb:top+:2', color: 'red' },
                      { id: 'l-2', from: 'inst:psu_neg', to: 'bb:top-:2', color: 'black' },
                      { id: 'l-3', from: 'bb:top+:6', to: 'inst:dmm_ma', color: 'yellow' },
                      { id: 'l-4', from: 'inst:dmm_com', to: 'bb:a30', color: 'blue' },
                      { id: 'l-5', from: 'bb:a36', to: 'bb:top-:8', color: 'black' },
                    ]);
                  }}
                  className={`studio-btn px-2.5 py-1 font-bold ${
                    selectedComponentId === 'lamp1'
                      ? 'bg-teal-600 text-white border-teal-700'
                      : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  لامپ تنگستن (غیرخطی)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {experiment.instruments.solenoidRig && (
        <Suspense fallback={null}>
          <SolenoidRigPanel
            positionCm={bench.probePositionCm}
            fieldMT={solution.solenoidFieldMT}
            onChangePosition={(cm) => setBench((b) => ({ ...b, probePositionCm: cm }))}
          />
        </Suspense>
      )}
    </>
  );

  const breadboardStageCard = (
    <div className="breadboard-direct py-0.5">
      <BreadboardSVG
        svgRef={breadboardSvgRef}
        components={components}
        lampGlow={solution.lampGlow}
        selectedComponentId={selectedComponentId}
        coreMaterial={bench.coreMaterial ?? 'air'}
        pendingFromPin={pendingFromPin}
        highlightedFromPin={highlightedFromPin}
        highlightedToPin={highlightedToPin}
        hoveredWire={hoveredWire}
        stripToNode={solution.stripToNode}
        nodeVoltagesDC={solution.nodeVoltagesDC}
        onSelectComponent={setSelectedComponentId}
        onPinClick={handlePinClick}
        onToggleSwitch={handleToggleSwitch}
      />
    </div>
  );

  const breadboardWorkflowSection = (
    <div className="flex flex-col gap-2 relative z-10">
      {workflowControls}
      {breadboardStageCard}
    </div>
  );

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col gap-2.5 px-2.5 py-2.5 sm:px-4 sm:py-3 max-w-[1680px] mx-auto">
      <div className="shrink-0 rise-in">
        <HeaderBar
          experiments={EXPERIMENTS}
          activeExp={experiment}
          onSelectExp={handleSelectExperiment}
          onOpenCatalog={() => setCatalogOpen(true)}
          mode={mode}
          onChangeMode={(m) => { setMode(m); setGuidanceFeedback(null); }}
          showCurrentFlow={showCurrentFlow}
          onToggleCurrentFlow={() => setShowCurrentFlow((v) => !v)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          reportRowCount={currentRows.length}
          onCaptureRow={handleCaptureReportRow}
          onOpenReport={() => setIsReportOpen(true)}
        />
      </div>

      <main
        ref={benchRef}
        onMouseMove={handleMouseMoveBench}
        className="no-print relative shrink-0 rounded-2xl border lab-mat-grid p-2.5 sm:p-3 overflow-x-hidden rise-in"
        style={{ animationDelay: '70ms' }}
      >
        <WireOverlay
          wires={wires}
          pinPositions={pinPositions}
          pendingFromPin={pendingFromPin}
          activeWireColor={activeWireColor}
          showCurrentFlow={showCurrentFlow}
          isCircuitEnergized={isCircuitEnergized}
          previewPathRef={previewPathRef}
          onRemoveWire={handleRemoveWire}
          onHoverWire={setHoveredWire}
        />

        {/* Bench zone header — live circuit status at a glance */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
          <div className="flex items-center gap-2 text-[10px] font-extrabold tracking-wide text-[var(--fg-muted)]">
            <CircuitBoard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>میز کار الکترونیک</span>
            <span className="hidden sm:inline text-[var(--ink-strong)]">/</span>
            <span className="hidden sm:inline text-[var(--fg-primary)]">{experiment.shortTitle}</span>
          </div>
          <div className="flex items-center gap-2.5 text-[10px] font-bold">
            <span className="flex items-center gap-1.5">
              <span className={`led-dot ${isCircuitEnergized ? 'led-live' : 'led-idle'}`} />
              <span className={isCircuitEnergized ? 'text-emerald-600 dark:text-emerald-300' : 'text-[var(--fg-muted)]'}>
                {isCircuitEnergized ? 'مدار تغذیه‌دار' : 'مدار بی‌تغذیه'}
              </span>
            </span>
            <span className="fa-nums flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-chrome)]/70 border border-[var(--ink-border)] text-[var(--fg-muted)] text-[10.5px]">
              <Cable className="w-3 h-3" />
              <span>{toPersianDigits(wires.length)} سیم</span>
            </span>
          </div>
        </div>

        {isThreeInst ? (
          <div className="flex flex-col gap-2">
            <div ref={rackRef} className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch relative z-10">
              {instrumentPanels}
            </div>
            <div className="w-full max-w-[780px] mx-auto flex flex-col gap-2 relative z-10">
              <div className="stage-plate rounded-xl p-1.5 sm:p-2">
                {breadboardStageCard}
              </div>
              {workflowControls}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <aside
              ref={rackRef}
              onScroll={recomputePinPositions}
              className={`${
                hasOscInTwoInst ? 'lg:col-span-6' : 'lg:col-span-5'
              } grid grid-cols-1 ${
                hasOscInTwoInst ? 'sm:grid-cols-12' : 'sm:grid-cols-2'
              } gap-2.5 items-stretch relative z-10`}
            >
              {instrumentPanels}
            </aside>
            <section
              className={`${
                hasOscInTwoInst ? 'lg:col-span-6' : 'lg:col-span-7'
              } flex flex-col justify-center stage-plate rounded-xl p-2 sm:p-2.5`}
            >
              {breadboardWorkflowSection}
            </section>
          </div>
        )}
      </main>

      <div className="flex-1 min-h-0 flex flex-col rise-in" style={{ animationDelay: '150ms' }}>
        <WorkbenchDock
          experiment={experiment}
          mode={mode}
          completedStepIds={completedStepIds}
          currentStepIndex={currentStepIndex}
          components={components}
          selectedComponentId={selectedComponentId}
          onSelectComponent={setSelectedComponentId}
          bench={bench}
          onChangeBench={setBench}
          solution={solution}
          rows={currentRows}
          onCaptureRow={handleCaptureReportRow}
          onDeleteRow={(rowId) =>
            setReportRowsByExp((prev) => ({
              ...prev,
              [experiment.id]: (prev[experiment.id] ?? []).filter((r) => r.id !== rowId),
            }))
          }
          onClearRows={() =>
            setReportRowsByExp((prev) => ({ ...prev, [experiment.id]: [] }))
          }
          onOpenReportModal={() => setIsReportOpen(true)}
        />
      </div>

      <Suspense fallback={null}>
        {catalogOpen && (
          <ExperimentCatalogModal
            isOpen={catalogOpen}
            experiments={EXPERIMENTS}
            activeExpId={experiment.id}
            onSelect={handleSelectExperiment}
            onClose={() => setCatalogOpen(false)}
          />
        )}
        {drawerOpen && (
          <TheoryDrawer
            isOpen={drawerOpen}
            initialTab={drawerTab}
            onClose={() => setDrawerOpen(false)}
            experiment={experiment}
            mode={mode}
            completedStepIds={completedStepIds}
            currentStepIndex={currentStepIndex}
            components={components}
          />
        )}
        {isReportOpen && (
          <LabReportModal
            isOpen={isReportOpen}
            onClose={() => setIsReportOpen(false)}
            experiment={experiment}
            rows={currentRows}
            onDeleteRow={(rowId) =>
              setReportRowsByExp((prev) => ({
                ...prev,
                [experiment.id]: (prev[experiment.id] ?? []).filter((r) => r.id !== rowId),
              }))
            }
            onClearRows={() =>
              setReportRowsByExp((prev) => ({ ...prev, [experiment.id]: [] }))
            }
            bench={bench}
            components={components}
          />
        )}
      </Suspense>
    </div>
  );
}

export default App;
