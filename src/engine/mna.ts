import { buildNetlistGraph, getStripKey } from './breadboard';
import { c, cAdd, cDiv, cMul, cSub, Complex, cAbs, cArgDeg, C_ZERO } from './complex';
import {
  BenchState,
  CircuitSolution,
  DmmDialMode,
  LabFault,
  PlacedComponent,
  Wire,
} from './types';
import { detectLabFaults } from './diagnostics';
import { formatSI } from '../utils/format';

const MU_0 = 4 * Math.PI * 1e-7;
const G_MIN = 1e-11;

interface VoltageSourceSpec {
  posNode: number;
  negNode: number;
  voltage: number;
}

interface ComplexVoltageSourceSpec {
  posNode: number;
  negNode: number;
  voltage: Complex;
}

export function solveLinearReal(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-15) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-18) continue;
      for (let cIdx = col; cIdx <= n; cIdx++) {
        M[r][cIdx] -= factor * M[col][cIdx];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return x;
}

export function solveLinearComplex(A: Complex[][], b: Complex[]): Complex[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M: Complex[][] = A.map((row, i) => [...row.map((v) => ({ ...v })), { ...b[i] }]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = cAbs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = cAbs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-15) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = cDiv(M[r][col], pivot);
      if (cAbs(factor) < 1e-18) continue;
      for (let cIdx = col; cIdx <= n; cIdx++) {
        M[r][cIdx] = cSub(M[r][cIdx], cMul(factor, M[col][cIdx]));
      }
    }
  }

  const x: Complex[] = new Array(n).fill(null).map(() => ({ ...C_ZERO }));
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum = cSub(sum, cMul(M[i][j], x[j]));
    }
    x[i] = cDiv(sum, M[i][i]);
  }
  return x;
}

/**
 * Returns effective core permeability multiplier and core eddy/hysteresis series loss resistance
 */
export function getCoreProperties(core: BenchState['coreMaterial'] = 'air'): {
  muFactor: number;
  coreLossOhm: number;
} {
  if (core === 'silicon_steel') return { muFactor: 4.2, coreLossOhm: 18 };
  if (core === 'ferrite') return { muFactor: 6.5, coreLossOhm: 4 };
  return { muFactor: 1.0, coreLossOhm: 0 };
}

/**
 * Applies temperature & alloy physics (Matthiessen's rule) for bridge & precision components
 */
function getEffectiveResistance(comp: PlacedComponent, bench: BenchState): number {
  const base = Math.max(0.01, comp.value);
  const temp = bench.ambientTempC ?? 20;
  const dt = temp - 20;
  if (dt === 0) return base;

  // Potentiometer / test arm in Wheatstone bridge (Exp 4):
  // Copper wire resistor exhibits strong TCR (+0.0039 / K), whereas Manganin has near-zero TCR (+2e-6 / K)
  if (comp.kind === 'potentiometer' && bench.bridgeAlloy) {
    const alpha = bench.bridgeAlloy === 'copper' ? 0.0039 : 0.000002;
    return base * (1 + alpha * dt);
  }
  return base;
}
const T_AMBIENT_K = 293.15;
const LAMP_KRAD = 1.6e-13;
const LAMP_KCOND = 4.5e-4;

/**
 * Solves steady-state tungsten filament temperature T (K) from Stefan-Boltzmann + conduction energy balance:
 * V^2 / R(T) = k_rad * (T^4 - T0^4) + k_cond * (T - T0), with R(T) = R0 * (T / T0)^1.2
 */
export function solveTungstenLampTempAndRes(vDrop: number, rCold: number): { tempK: number; resistance: number } {
  const vSq = vDrop * vDrop;
  if (vSq < 1e-6) {
    return { tempK: T_AMBIENT_K, resistance: rCold };
  }
  let T = T_AMBIENT_K + 400;
  for (let i = 0; i < 8; i++) {
    const ratio = T / T_AMBIENT_K;
    const rT = rCold * Math.pow(ratio, 1.2);
    const pElec = vSq / rT;
    const pLoss = LAMP_KRAD * (Math.pow(T, 4) - Math.pow(T_AMBIENT_K, 4)) + LAMP_KCOND * (T - T_AMBIENT_K);
    const f = pElec - pLoss;
    const dpElec = (-1.2 * pElec) / T;
    const dpLoss = 4 * LAMP_KRAD * Math.pow(T, 3) + LAMP_KCOND;
    const df = dpElec - dpLoss;
    const nextT = T - f / df;
    T = Math.max(T_AMBIENT_K, Math.min(3300, nextT));
  }
  return {
    tempK: T,
    resistance: rCold * Math.pow(T / T_AMBIENT_K, 1.2),
  };
}
function isInstrumentWired(wires: Wire[], pin: string): boolean {
  return wires.some((w) => w.from === pin || w.to === pin);
}

/**
 * Finite solenoid axial magnetic field B(x) / I (Tesla per Amp)
 */
export function solenoidFieldFactor(
  turns: number,
  lengthM: number,
  radiusM: number,
  xMeters: number
): number {
  const n = turns / Math.max(lengthM, 0.01);
  const x1 = xMeters + lengthM / 2;
  const x2 = xMeters - lengthM / 2;
  const term1 = x1 / Math.hypot(x1, radiusM);
  const term2 = x2 / Math.hypot(x2, radiusM);
  return 0.5 * MU_0 * n * (term1 - term2);
}

function isJackMatchingDial(dial: DmmDialMode, wires: Wire[]): { valid: boolean; redPin: string | null } {
  const hasV = isInstrumentWired(wires, 'inst:dmm_v_ohm');
  const hasMa = isInstrumentWired(wires, 'inst:dmm_ma');
  const has10a = isInstrumentWired(wires, 'inst:dmm_10a');

  if (dial === 'OFF') return { valid: true, redPin: null };
  if (dial === 'V_DC' || dial === 'V_AC' || dial === 'OHM') {
    if (hasMa || has10a) return { valid: false, redPin: hasMa ? 'inst:dmm_ma' : 'inst:dmm_10a' };
    return { valid: true, redPin: hasV ? 'inst:dmm_v_ohm' : null };
  }
  if (dial === 'MA') {
    if (hasV || has10a) return { valid: false, redPin: hasV ? 'inst:dmm_v_ohm' : 'inst:dmm_10a' };
    return { valid: true, redPin: hasMa ? 'inst:dmm_ma' : null };
  }
  if (dial === 'A10') {
    if (hasV || hasMa) return { valid: false, redPin: hasV ? 'inst:dmm_v_ohm' : 'inst:dmm_ma' };
    return { valid: true, redPin: has10a ? 'inst:dmm_10a' : null };
  }
  return { valid: true, redPin: null };
}

function stampConductance(G: number[][], nA: number, nB: number, g: number) {
  if (nA === nB) return;
  if (nA > 0) G[nA - 1][nA - 1] += g;
  if (nB > 0) G[nB - 1][nB - 1] += g;
  if (nA > 0 && nB > 0) {
    G[nA - 1][nB - 1] -= g;
    G[nB - 1][nA - 1] -= g;
  }
}

function stampCurrentSource(rhs: number[], nFrom: number, nTo: number, current: number) {
  // Current flows from nFrom -> nTo inside component (so leaves nFrom, enters nTo)
  if (nFrom > 0) rhs[nFrom - 1] -= current;
  if (nTo > 0) rhs[nTo - 1] += current;
}

function stampComplexAdmittance(Y: Complex[][], nA: number, nB: number, y: Complex) {
  if (nA === nB) return;
  if (nA > 0) Y[nA - 1][nA - 1] = cAdd(Y[nA - 1][nA - 1], y);
  if (nB > 0) Y[nB - 1][nB - 1] = cAdd(Y[nB - 1][nB - 1], y);
  if (nA > 0 && nB > 0) {
    Y[nA - 1][nB - 1] = cSub(Y[nA - 1][nB - 1], y);
    Y[nB - 1][nA - 1] = cSub(Y[nB - 1][nA - 1], y);
  }
}

export interface TransientCapacitorState {
  /** Map from component ID -> voltage V(pin0) - V(pin1) */
  capVoltages: Map<string, number>;
}

/**
 * Solves DC (with optional Transient Backward-Euler capacitor companion models)
 */
function solveDCType(
  wires: Wire[],
  components: PlacedComponent[],
  bench: BenchState,
  options?: {
    overridePsuVoltage?: number;
    injectOhmmeterTest?: boolean;
    transient?: { dt: number; prev: TransientCapacitorState };
  }
): {
  nodeVoltages: Map<number, number>;
  branchCurrents: Map<string, number>;
  psuCurrent: number;
  actualPsuVoltage: number;
  inCurrentLimit: boolean;
  lampGlow: Map<string, number>;
  stripToNode: Map<string, number>;
  newCapVoltages: Map<string, number>;
} {
  const net = buildNetlistGraph(wires, components, { mergeOscGrounds: true });
  const numUnknownNodes = Math.max(0, net.nodeCount - 1);

  const psuWired =
    isInstrumentWired(wires, 'inst:psu_pos') &&
    isInstrumentWired(wires, 'inst:psu_neg');
  const psuActive = bench.psu.enabled && psuWired && !options?.injectOhmmeterTest;

  const comWired = isInstrumentWired(wires, 'inst:dmm_com');
  const vOhmWired = isInstrumentWired(wires, 'inst:dmm_v_ohm');
  const maWired = isInstrumentWired(wires, 'inst:dmm_ma');
  const a10Wired = isInstrumentWired(wires, 'inst:dmm_10a');

  // Track lamp dynamic resistance across iterations
  const lampRes = new Map<string, number>();
  for (const comp of components) {
    if (comp.kind === 'lamp') {
      lampRes.set(comp.id, comp.meta?.coldResistance ?? 22);
    }
  }

  let effectivePsuVoltage = options?.overridePsuVoltage ?? bench.psu.voltage;
  let psuCurrent = 0;
  let inCurrentLimit = false;

  let finalNodeVoltages = new Map<number, number>([[0, 0]]);
  let finalBranchCurrents = new Map<string, number>();
  const lampGlow = new Map<string, number>();
  const newCapVoltages = new Map<string, number>();

  const hasLamp = components.some((c) => c.kind === 'lamp');
  const maxIter = hasLamp ? 14 : 2;

  for (let iter = 0; iter < maxIter; iter++) {
    const vSources: VoltageSourceSpec[] = [];
    // If PSU active, reserve 1 internal voltage source for ideal EMF behind internalResistance
    let psuNodeInt = -1;
    let totalNodes = numUnknownNodes;

    if (psuActive) {
      psuNodeInt = net.nodeCount; // extra internal node index
      totalNodes += 1;
      const psuNegNode = net.stripToNode.get('inst:psu_neg') ?? 0;
      vSources.push({
        posNode: psuNodeInt,
        negNode: psuNegNode,
        voltage: effectivePsuVoltage,
      });
    }

    const dim = totalNodes + vSources.length;
    const A: number[][] = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const b: number[] = new Array(dim).fill(0);

    // G_MIN shunt to ground for numerical stability
    for (let i = 0; i < totalNodes; i++) {
      A[i][i] += G_MIN;
    }

    // PSU internal resistance between psuNodeInt and inst:psu_pos
    if (psuActive) {
      const psuPosNode = net.stripToNode.get('inst:psu_pos') ?? 0;
      const rInt = Math.max(0.05, bench.psu.internalResistance);
      stampConductance(A, psuNodeInt, psuPosNode, 1 / rInt);
    }

    // Stamp components
    for (const comp of components) {
      if (comp.pins.length < 2 || comp.kind === 'switch_spdt') continue;
      const n0 = net.stripToNode.get(getStripKey(comp.pins[0])) ?? 0;
      const n1 = net.stripToNode.get(getStripKey(comp.pins[1])) ?? 0;

      if (comp.kind === 'resistor' || comp.kind === 'potentiometer') {
        const g = 1 / getEffectiveResistance(comp, bench);
        stampConductance(A, n0, n1, g);
      } else if (comp.kind === 'lamp') {
        const r = lampRes.get(comp.id) ?? 22;
        stampConductance(A, n0, n1, 1 / r);
      } else if (comp.kind === 'inductor' || comp.kind === 'coil_primary' || comp.kind === 'coil_secondary') {
        const rCoil = comp.kind === 'inductor' ? 5 : 8;
        stampConductance(A, n0, n1, 1 / rCoil);
      } else if (comp.kind === 'capacitor' || comp.kind === 'electrolytic_capacitor') {
        if (options?.transient) {
          const dt = Math.max(1e-5, options.transient.dt);
          const gEq = comp.value / dt;
          const vPrev = options.transient.prev.capVoltages.get(comp.id) ?? 0;
          stampConductance(A, n0, n1, gEq);
          // Ieq = gEq * vPrev entering n0, leaving n1
          stampCurrentSource(b, n1, n0, gEq * vPrev);
        } else {
          stampConductance(A, n0, n1, 1e-11);
        }
      }
    }

    // DMM instrument load
    if (comWired && !bench.dmm.fuseBlown) {
      const nCom = net.stripToNode.get('inst:dmm_com') ?? 0;
      if ((bench.dmm.dial === 'V_DC' || bench.dmm.dial === 'V_AC') && vOhmWired) {
        const nV = net.stripToNode.get('inst:dmm_v_ohm') ?? 0;
        stampConductance(A, nV, nCom, 1 / 1e7);
      } else if (bench.dmm.dial === 'MA' && maWired) {
        const nMa = net.stripToNode.get('inst:dmm_ma') ?? 0;
        stampConductance(A, nMa, nCom, 1 / 1.0);
      } else if (bench.dmm.dial === 'A10' && a10Wired) {
        const n10 = net.stripToNode.get('inst:dmm_10a') ?? 0;
        stampConductance(A, n10, nCom, 1 / 0.05);
      } else if (bench.dmm.dial === 'OHM' && vOhmWired && options?.injectOhmmeterTest) {
        const nV = net.stripToNode.get('inst:dmm_v_ohm') ?? 0;
        // Inject 1 mA from COM -> V/Ohm internally so current flows out of V/Ohm into DUT and back to COM
        stampCurrentSource(b, nCom, nV, 0.001);
        stampConductance(A, nV, nCom, 1 / 1e8);
      }
    }

    // Oscilloscope 1 MOhm inputs
    if (
      isInstrumentWired(wires, 'inst:osc_ch1_tip') &&
      isInstrumentWired(wires, 'inst:osc_ch1_gnd')
    ) {
      const nT = net.stripToNode.get('inst:osc_ch1_tip') ?? 0;
      const nG = net.stripToNode.get('inst:osc_ch1_gnd') ?? 0;
      stampConductance(A, nT, nG, 1 / 1e6);
    }
    if (
      isInstrumentWired(wires, 'inst:osc_ch2_tip') &&
      isInstrumentWired(wires, 'inst:osc_ch2_gnd')
    ) {
      const nT = net.stripToNode.get('inst:osc_ch2_tip') ?? 0;
      const nG = net.stripToNode.get('inst:osc_ch2_gnd') ?? 0;
      stampConductance(A, nT, nG, 1 / 1e6);
    }

    // Stamp voltage sources
    vSources.forEach((vs, idx) => {
      const row = totalNodes + idx;
      if (vs.posNode > 0) {
        A[row][vs.posNode - 1] += 1;
        A[vs.posNode - 1][row] += 1;
      }
      if (vs.negNode > 0) {
        A[row][vs.negNode - 1] -= 1;
        A[vs.negNode - 1][row] -= 1;
      }
      b[row] = vs.voltage;
    });

    const sol = solveLinearReal(A, b);
    if (!sol) break;

    const nv = new Map<number, number>([[0, 0]]);
    for (let i = 1; i <= totalNodes; i++) {
      nv.set(i, sol[i - 1]);
    }

    if (psuActive) {
      const vInt = nv.get(psuNodeInt) ?? 0;
      const vPos = nv.get(net.stripToNode.get('inst:psu_pos') ?? 0) ?? 0;
      const rInt = Math.max(0.05, bench.psu.internalResistance);
      psuCurrent = (vInt - vPos) / rInt;

      // Check current limit on first pass and clamp if needed
      if (iter === 0 && psuCurrent > bench.psu.currentLimit && bench.psu.voltage > 0) {
        inCurrentLimit = true;
        const rLoadEq = Math.max(0.001, (vPos - (nv.get(net.stripToNode.get('inst:psu_neg') ?? 0) ?? 0)) / Math.max(psuCurrent, 1e-6));
        effectivePsuVoltage = bench.psu.currentLimit * (rLoadEq + rInt);
        continue;
      }
    }

    // Update lamp nonlinear resistance via Stefan-Boltzmann + R(T) = R0*(T/T0)^1.2 energy balance
    if (hasLamp) {
      for (const comp of components) {
        if (comp.kind !== 'lamp') continue;
        const n0 = net.stripToNode.get(getStripKey(comp.pins[0])) ?? 0;
        const n1 = net.stripToNode.get(getStripKey(comp.pins[1])) ?? 0;
        const vDrop = Math.abs((nv.get(n0) ?? 0) - (nv.get(n1) ?? 0));
        const rCold = comp.meta?.coldResistance ?? 22;
        const currR = lampRes.get(comp.id) ?? rCold;
        const { resistance: targetR } = solveTungstenLampTempAndRes(vDrop, rCold);
        lampRes.set(comp.id, 0.5 * currR + 0.5 * targetR);
      }
    }

    finalNodeVoltages = nv;
    finalBranchCurrents = new Map<string, number>();

    for (const comp of components) {
      if (comp.pins.length < 2 || comp.kind === 'switch_spdt') continue;
      const n0 = net.stripToNode.get(getStripKey(comp.pins[0])) ?? 0;
      const n1 = net.stripToNode.get(getStripKey(comp.pins[1])) ?? 0;
      const vDiff = (nv.get(n0) ?? 0) - (nv.get(n1) ?? 0);

      if (comp.kind === 'resistor' || comp.kind === 'potentiometer') {
        finalBranchCurrents.set(comp.id, vDiff / getEffectiveResistance(comp, bench));
      } else if (comp.kind === 'lamp') {
        const r = lampRes.get(comp.id) ?? 22;
        const iLamp = vDiff / r;
        finalBranchCurrents.set(comp.id, iLamp);
        const power = Math.abs(vDiff * iLamp);
        lampGlow.set(comp.id, Math.min(1, power / 1.2));
      } else if (comp.kind === 'inductor' || comp.kind === 'coil_primary' || comp.kind === 'coil_secondary') {
        finalBranchCurrents.set(comp.id, vDiff / (comp.kind === 'inductor' ? 5 : 8));
      } else if (comp.kind === 'capacitor' || comp.kind === 'electrolytic_capacitor') {
        newCapVoltages.set(comp.id, vDiff);
        if (options?.transient) {
          const dt = Math.max(1e-5, options.transient.dt);
          const vPrev = options.transient.prev.capVoltages.get(comp.id) ?? 0;
          finalBranchCurrents.set(comp.id, (comp.value * (vDiff - vPrev)) / dt);
        } else {
          finalBranchCurrents.set(comp.id, 0);
        }
      }
    }
  }

  const psuPosNode = net.stripToNode.get('inst:psu_pos') ?? 0;
  const psuNegNode = net.stripToNode.get('inst:psu_neg') ?? 0;
  const actualPsuVoltage = psuActive
    ? (finalNodeVoltages.get(psuPosNode) ?? 0) - (finalNodeVoltages.get(psuNegNode) ?? 0)
    : bench.psu.enabled
      ? bench.psu.voltage
      : 0;

  return {
    nodeVoltages: finalNodeVoltages,
    branchCurrents: finalBranchCurrents,
    psuCurrent: Math.max(0, psuCurrent),
    actualPsuVoltage,
    inCurrentLimit,
    lampGlow,
    stripToNode: net.stripToNode,
    newCapVoltages,
  };
}

/**
 * Solves Complex AC MNA at a given angular frequency omega & peak source voltage
 */
function solveACHarmonic(
  wires: Wire[],
  components: PlacedComponent[],
  bench: BenchState,
  freqHz: number,
  sourcePeak: Complex
): {
  nodeVoltages: Map<number, Complex>;
  branchCurrents: Map<string, Complex>;
  stripToNode: Map<string, number>;
} {
  const net = buildNetlistGraph(wires, components, { mergeOscGrounds: true });
  const fgWired =
    isInstrumentWired(wires, 'inst:fg_out') &&
    isInstrumentWired(wires, 'inst:fg_gnd');

  const omega = 2 * Math.PI * Math.max(0.01, freqHz);
  const vSources: ComplexVoltageSourceSpec[] = [];
  let fgIntNode = -1;
  let totalNodes = Math.max(0, net.nodeCount - 1);

  if (bench.fg.enabled && fgWired && cAbs(sourcePeak) > 1e-12) {
    fgIntNode = net.nodeCount;
    totalNodes += 1;
    const fgGndNode = net.stripToNode.get('inst:fg_gnd') ?? 0;
    vSources.push({
      posNode: fgIntNode,
      negNode: fgGndNode,
      voltage: sourcePeak,
    });
  }

  // Check if there is a primary-secondary coil pair for Faraday mutual induction (Exp 9)
  const primaryCoil = components.find((cp) => cp.kind === 'coil_primary');
  const secondaryCoil = components.find((cp) => cp.kind === 'coil_secondary');

  // Helper to assemble & solve given optional secondary induced EMF
  const solvePass = (secInducedEmf: Complex | null) => {
    const localSources = [...vSources];
    let secIntNode = -1;
    let passNodes = totalNodes;

    if (secInducedEmf && secondaryCoil && secondaryCoil.pins.length >= 2) {
      secIntNode = totalNodes + 1;
      passNodes += 1;
      const nSec1 = net.stripToNode.get(getStripKey(secondaryCoil.pins[1])) ?? 0;
      localSources.push({
        posNode: secIntNode,
        negNode: nSec1,
        voltage: secInducedEmf,
      });
    }

    const dim = passNodes + localSources.length;
    const Y: Complex[][] = Array.from({ length: dim }, () =>
      Array.from({ length: dim }, () => ({ ...C_ZERO }))
    );
    const rhs: Complex[] = Array.from({ length: dim }, () => ({ ...C_ZERO }));

    for (let i = 0; i < passNodes; i++) {
      Y[i][i] = cAdd(Y[i][i], c(G_MIN, 0));
    }

    if (fgIntNode > 0) {
      const fgOutNode = net.stripToNode.get('inst:fg_out') ?? 0;
      // Standard 50-Ohm FG output impedance (or 5 Ohm for clean textbook measurements in RLC?
      // Let's use 10 Ohm so Q-factor stays crisp while realistic)
      stampComplexAdmittance(Y, fgIntNode, fgOutNode, c(1 / 10, 0));
    }

    const coreProps = getCoreProperties(bench.coreMaterial);
    for (const comp of components) {
      if (comp.pins.length < 2 || comp.kind === 'switch_spdt') continue;
      const n0 = net.stripToNode.get(getStripKey(comp.pins[0])) ?? 0;
      const n1 = net.stripToNode.get(getStripKey(comp.pins[1])) ?? 0;

      if (comp.kind === 'resistor' || comp.kind === 'potentiometer') {
        stampComplexAdmittance(Y, n0, n1, c(1 / getEffectiveResistance(comp, bench), 0));
      } else if (comp.kind === 'lamp') {
        stampComplexAdmittance(Y, n0, n1, c(1 / (comp.meta?.coldResistance ?? 30), 0));
      } else if (comp.kind === 'capacitor' || comp.kind === 'electrolytic_capacitor') {
        stampComplexAdmittance(Y, n0, n1, c(0, omega * comp.value));
      } else if (comp.kind === 'inductor' || comp.kind === 'coil_primary') {
        const baseRL = comp.kind === 'inductor' ? 5 : 8;
        const rL = baseRL + coreProps.coreLossOhm;
        const lEff = comp.value * coreProps.muFactor;
        const zL = c(rL, omega * lEff);
        stampComplexAdmittance(Y, n0, n1, cDiv(c(1, 0), zL));
      } else if (comp.kind === 'coil_secondary') {
        const zL = c(8, omega * comp.value * coreProps.muFactor);
        if (secIntNode > 0) {
          stampComplexAdmittance(Y, secIntNode, n0, cDiv(c(1, 0), zL));
        } else {
          stampComplexAdmittance(Y, n0, n1, cDiv(c(1, 0), zL));
        }
      }
    }

    // DMM AC load
    if (
      isInstrumentWired(wires, 'inst:dmm_com') &&
      isInstrumentWired(wires, 'inst:dmm_v_ohm') &&
      (bench.dmm.dial === 'V_AC' || bench.dmm.dial === 'V_DC')
    ) {
      const nV = net.stripToNode.get('inst:dmm_v_ohm') ?? 0;
      const nC = net.stripToNode.get('inst:dmm_com') ?? 0;
      stampComplexAdmittance(Y, nV, nC, c(1 / 1e7, 0));
    }

    // Oscilloscope inputs (1 MOhm)
    if (
      isInstrumentWired(wires, 'inst:osc_ch1_tip') &&
      isInstrumentWired(wires, 'inst:osc_ch1_gnd')
    ) {
      const nT = net.stripToNode.get('inst:osc_ch1_tip') ?? 0;
      const nG = net.stripToNode.get('inst:osc_ch1_gnd') ?? 0;
      stampComplexAdmittance(Y, nT, nG, c(1 / 1e6, 0));
    }
    if (
      isInstrumentWired(wires, 'inst:osc_ch2_tip') &&
      isInstrumentWired(wires, 'inst:osc_ch2_gnd')
    ) {
      const nT = net.stripToNode.get('inst:osc_ch2_tip') ?? 0;
      const nG = net.stripToNode.get('inst:osc_ch2_gnd') ?? 0;
      stampComplexAdmittance(Y, nT, nG, c(1 / 1e6, 0));
    }

    localSources.forEach((vs, idx) => {
      const row = passNodes + idx;
      if (vs.posNode > 0) {
        Y[row][vs.posNode - 1] = cAdd(Y[row][vs.posNode - 1], c(1, 0));
        Y[vs.posNode - 1][row] = cAdd(Y[vs.posNode - 1][row], c(1, 0));
      }
      if (vs.negNode > 0) {
        Y[row][vs.negNode - 1] = cSub(Y[row][vs.negNode - 1], c(1, 0));
        Y[vs.negNode - 1][row] = cSub(Y[vs.negNode - 1][row], c(1, 0));
      }
      rhs[row] = vs.voltage;
    });

    const sol = solveLinearComplex(Y, rhs);
    const nv = new Map<number, Complex>([[0, { ...C_ZERO }]]);
    const bc = new Map<string, Complex>();
    if (!sol) return { nv, bc };

    for (let i = 1; i <= passNodes; i++) {
      nv.set(i, sol[i - 1]);
    }

    const corePropsBc = getCoreProperties(bench.coreMaterial);
    for (const comp of components) {
      if (comp.pins.length < 2 || comp.kind === 'switch_spdt') continue;
      const n0 = net.stripToNode.get(getStripKey(comp.pins[0])) ?? 0;
      const n1 = net.stripToNode.get(getStripKey(comp.pins[1])) ?? 0;
      const vDiff = cSub(nv.get(n0) ?? C_ZERO, nv.get(n1) ?? C_ZERO);

      if (comp.kind === 'resistor' || comp.kind === 'potentiometer') {
        bc.set(comp.id, cDiv(vDiff, c(getEffectiveResistance(comp, bench), 0)));
      } else if (comp.kind === 'capacitor' || comp.kind === 'electrolytic_capacitor') {
        bc.set(comp.id, cMul(vDiff, c(0, omega * comp.value)));
      } else if (comp.kind === 'inductor' || comp.kind === 'coil_primary') {
        const baseRL = comp.kind === 'inductor' ? 5 : 8;
        const rL = baseRL + corePropsBc.coreLossOhm;
        bc.set(comp.id, cDiv(vDiff, c(rL, omega * comp.value * corePropsBc.muFactor)));
      }
    }
    return { nv, bc };
  };

  let pass = solvePass(null);

  // If primary + secondary coils exist (Exp 9), compute mutual inductance EMF = -j*omega*M*I1
  if (primaryCoil && secondaryCoil) {
    const coreProps = getCoreProperties(bench.coreMaterial);
    const i1 = pass.bc.get(primaryCoil.id) ?? C_ZERO;
    const N1 = primaryCoil.meta?.turns ?? 400;
    const len = primaryCoil.meta?.lengthMeters ?? 0.12;
    const rad1 = primaryCoil.meta?.radiusMeters ?? 0.025;
    const N2 = secondaryCoil.meta?.turns ?? 200;
    const rad2 = secondaryCoil.meta?.radiusMeters ?? 0.018;
    const xM = bench.probePositionCm / 100;
    const bFactor = solenoidFieldFactor(N1, len, rad1, xM);
    const area2 = Math.PI * rad2 * rad2;
    const mutualH = N2 * area2 * bFactor * 12 * coreProps.muFactor;
    const vInd2 = cMul(c(0, -omega * mutualH), i1);
    pass = solvePass(vInd2);
  }

  return {
    nodeVoltages: pass.nv,
    branchCurrents: pass.bc,
    stripToNode: net.stripToNode,
  };
}

/**
 * Main entry point: solves complete bench state (DC + AC + Oscilloscope + DMM + Faults)
 */
export function solveCircuit(
  wires: Wire[],
  components: PlacedComponent[],
  bench: BenchState,
  options?: {
    transientState?: TransientCapacitorState;
    transientHistory?: { ch1: number[]; timeSpan: number };
    dt?: number;
  }
): { solution: CircuitSolution; nextTransientState: TransientCapacitorState } {
  const net = buildNetlistGraph(wires, components, { mergeOscGrounds: true });

  // 1. Solve DC (or Transient step)
  const dcResult = solveDCType(
    wires,
    components,
    bench,
    options?.transientState
      ? { transient: { dt: options.dt ?? 0.05, prev: options.transientState } }
      : undefined
  );

  // 2. Solve AC Fundamental + Harmonics if FG enabled
  const fgWired =
    isInstrumentWired(wires, 'inst:fg_out') &&
    isInstrumentWired(wires, 'inst:fg_gnd');
  const peakAmp = bench.fg.enabled && fgWired ? bench.fg.vpp / 2 : 0;

  // Fourier coefficients for unit-amplitude sine, square, triangle
  const harmonics: { k: number; amp: Complex }[] = [];
  if (peakAmp > 0) {
    if (bench.fg.waveform === 'sine') {
      harmonics.push({ k: 1, amp: c(peakAmp, 0) });
    } else if (bench.fg.waveform === 'square') {
      for (let m = 0; m < 15; m++) {
        const k = 2 * m + 1;
        harmonics.push({ k, amp: c((peakAmp * 4) / (Math.PI * k), 0) });
      }
    } else if (bench.fg.waveform === 'triangle') {
      for (let m = 0; m < 15; m++) {
        const k = 2 * m + 1;
        const sign = m % 2 === 0 ? 1 : -1;
        harmonics.push({
          k,
          amp: c((peakAmp * 8 * sign) / (Math.PI * Math.PI * k * k), 0),
        });
      }
    }
  }

  const emptyAC = {
    nodeVoltages: new Map<number, Complex>([[0, { ...C_ZERO }]]),
    branchCurrents: new Map<string, Complex>(),
    stripToNode: net.stripToNode,
  };

  const fundamentalAC =
    peakAmp > 0
      ? solveACHarmonic(wires, components, bench, bench.fg.frequency, c(peakAmp, 0))
      : emptyAC;

  const harmonicSolutions =
    peakAmp > 0
      ? harmonics.map((h) => ({
          k: h.k,
          sol:
            h.k === 1 && bench.fg.waveform === 'sine'
              ? fundamentalAC
              : solveACHarmonic(wires, components, bench, bench.fg.frequency * h.k, h.amp),
        }))
      : [];

  // 3. Build Oscilloscope waveforms (200 samples across 10 horizontal divisions)
  const timeSpan = bench.osc.timeDiv * 10;
  const numSamples = 200;
  const ch1Connected =
    isInstrumentWired(wires, 'inst:osc_ch1_tip') &&
    isInstrumentWired(wires, 'inst:osc_ch1_gnd');
  const ch2Connected =
    isInstrumentWired(wires, 'inst:osc_ch2_tip') &&
    isInstrumentWired(wires, 'inst:osc_ch2_gnd');

  const ch1Floating =
    isInstrumentWired(wires, 'inst:osc_ch1_tip') &&
    !isInstrumentWired(wires, 'inst:osc_ch1_gnd');
  const ch2Floating =
    isInstrumentWired(wires, 'inst:osc_ch2_tip') &&
    !isInstrumentWired(wires, 'inst:osc_ch2_gnd');

  const nCh1Tip = net.stripToNode.get('inst:osc_ch1_tip') ?? 0;
  const nCh1Gnd = net.stripToNode.get('inst:osc_ch1_gnd') ?? 0;
  const nCh2Tip = net.stripToNode.get('inst:osc_ch2_tip') ?? 0;
  const nCh2Gnd = net.stripToNode.get('inst:osc_ch2_gnd') ?? 0;

  const ch1Dc = ch1Connected
    ? (dcResult.nodeVoltages.get(nCh1Tip) ?? 0) - (dcResult.nodeVoltages.get(nCh1Gnd) ?? 0)
    : 0;
  const ch2Dc = ch2Connected
    ? (dcResult.nodeVoltages.get(nCh2Tip) ?? 0) - (dcResult.nodeVoltages.get(nCh2Gnd) ?? 0)
    : 0;

  let ch1Samples = new Array<number>(numSamples).fill(0);
  const ch2Samples = new Array<number>(numSamples).fill(0);

  if (options?.transientHistory && ch1Connected) {
    ch1Samples = [...options.transientHistory.ch1];
  } else {
    for (let i = 0; i < numSamples; i++) {
      const t = (i / (numSamples - 1)) * timeSpan;
      let v1 = ch1Dc;
      let v2 = ch2Dc;

      if (ch1Floating) {
        v1 += 1.4 * Math.sin(2 * Math.PI * 50 * t) + 0.35 * Math.sin(2 * Math.PI * 150 * t);
      }
      if (ch2Floating) {
        v2 += 1.2 * Math.sin(2 * Math.PI * 50 * t + 0.7) + 0.3 * Math.cos(2 * Math.PI * 150 * t);
      }

      if (peakAmp > 0) {
        for (const hs of harmonicSolutions) {
          const w = 2 * Math.PI * bench.fg.frequency * hs.k;
          if (ch1Connected) {
            const c1 = cSub(
              hs.sol.nodeVoltages.get(nCh1Tip) ?? C_ZERO,
              hs.sol.nodeVoltages.get(nCh1Gnd) ?? C_ZERO
            );
            v1 += c1.re * Math.sin(w * t) + c1.im * Math.cos(w * t);
          }
          if (ch2Connected) {
            const c2 = cSub(
              hs.sol.nodeVoltages.get(nCh2Tip) ?? C_ZERO,
              hs.sol.nodeVoltages.get(nCh2Gnd) ?? C_ZERO
            );
            v2 += c2.re * Math.sin(w * t) + c2.im * Math.cos(w * t);
          }
        }
      }
      ch1Samples[i] = v1;
      ch2Samples[i] = v2;
    }
  }

  const calcStats = (samples: number[]) => {
    let min = Infinity;
    let max = -Infinity;
    let sumSq = 0;
    for (const v of samples) {
      if (v < min) min = v;
      if (v > max) max = v;
      sumSq += v * v;
    }
    return {
      vpp: samples.length ? max - min : 0,
      vrms: samples.length ? Math.sqrt(sumSq / samples.length) : 0,
    };
  };

  const s1 = calcStats(ch1Samples);
  const s2 = calcStats(ch2Samples);

  // Fundamental phase difference CH2 relative to CH1
  let phaseDiffDeg = 0;
  if (ch1Connected && ch2Connected && peakAmp > 0) {
    const p1 = cSub(
      fundamentalAC.nodeVoltages.get(nCh1Tip) ?? C_ZERO,
      fundamentalAC.nodeVoltages.get(nCh1Gnd) ?? C_ZERO
    );
    const p2 = cSub(
      fundamentalAC.nodeVoltages.get(nCh2Tip) ?? C_ZERO,
      fundamentalAC.nodeVoltages.get(nCh2Gnd) ?? C_ZERO
    );
    if (cAbs(p1) > 1e-4 && cAbs(p2) > 1e-4) {
      let diff = cArgDeg(p2) - cArgDeg(p1);
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      phaseDiffDeg = diff;
    }
  }

  // 4. Compute DMM Reading
  const jackCheck = isJackMatchingDial(bench.dmm.dial, wires);
  const comConnected = isInstrumentWired(wires, 'inst:dmm_com');
  let dmmDisplay = '0.00';
  let dmmUnit = '';
  let dmmNumeric: number | null = 0;
  let dmmOverload = false;

  if (bench.dmm.dial === 'OFF') {
    dmmDisplay = 'OFF';
    dmmNumeric = null;
  } else if (bench.dmm.fuseBlown && (bench.dmm.dial === 'MA' || bench.dmm.dial === 'A10')) {
    dmmDisplay = 'FUSE!';
    dmmNumeric = null;
    dmmOverload = true;
  } else if (!jackCheck.valid) {
    dmmDisplay = 'LEAD ERR';
    dmmNumeric = null;
  } else if (!comConnected || !jackCheck.redPin) {
    dmmDisplay = bench.dmm.dial === 'OHM' ? 'OL' : '0.00';
    dmmUnit = bench.dmm.dial === 'OHM' ? 'Ω' : bench.dmm.dial === 'MA' ? 'mA' : bench.dmm.dial === 'A10' ? 'A' : 'V';
    dmmNumeric = bench.dmm.dial === 'OHM' ? null : 0;
    dmmOverload = bench.dmm.dial === 'OHM';
  } else {
    const nCom = net.stripToNode.get('inst:dmm_com') ?? 0;
    const nRed = net.stripToNode.get(jackCheck.redPin) ?? 0;

    if (bench.dmm.dial === 'V_DC') {
      const v = (dcResult.nodeVoltages.get(nRed) ?? 0) - (dcResult.nodeVoltages.get(nCom) ?? 0);
      dmmNumeric = v;
      dmmDisplay = v.toFixed(2);
      dmmUnit = 'V DC';
    } else if (bench.dmm.dial === 'V_AC') {
      const cVal = cSub(
        fundamentalAC.nodeVoltages.get(nRed) ?? C_ZERO,
        fundamentalAC.nodeVoltages.get(nCom) ?? C_ZERO
      );
      const vrms = cAbs(cVal) / Math.SQRT2;
      dmmNumeric = vrms;
      dmmDisplay = vrms.toFixed(3);
      dmmUnit = 'V AC';
    } else if (bench.dmm.dial === 'MA') {
      const vDrop = (dcResult.nodeVoltages.get(nRed) ?? 0) - (dcResult.nodeVoltages.get(nCom) ?? 0);
      const iAmps = vDrop / 1.0;
      const iMa = iAmps * 1000;
      if (Math.abs(iMa) > 400) {
        dmmDisplay = 'OL (FUSE)';
        dmmUnit = 'mA';
        dmmOverload = true;
        dmmNumeric = null;
      } else {
        dmmNumeric = iMa;
        dmmDisplay = iMa.toFixed(2);
        dmmUnit = 'mA';
      }
    } else if (bench.dmm.dial === 'A10') {
      const vDrop = (dcResult.nodeVoltages.get(nRed) ?? 0) - (dcResult.nodeVoltages.get(nCom) ?? 0);
      const iAmps = vDrop / 0.05;
      dmmNumeric = iAmps;
      dmmDisplay = iAmps.toFixed(3);
      dmmUnit = 'A';
    } else if (bench.dmm.dial === 'OHM') {
      if ((bench.psu.enabled && isInstrumentWired(wires, 'inst:psu_pos')) || (bench.fg.enabled && fgWired)) {
        dmmDisplay = 'ERR LIVE';
        dmmUnit = 'Ω';
        dmmNumeric = null;
      } else {
        const ohmTest = solveDCType(wires, components, bench, { injectOhmmeterTest: true });
        const nC = ohmTest.stripToNode.get('inst:dmm_com') ?? 0;
        const nR = ohmTest.stripToNode.get('inst:dmm_v_ohm') ?? 0;
        const vMeas = (ohmTest.nodeVoltages.get(nR) ?? 0) - (ohmTest.nodeVoltages.get(nC) ?? 0);
        const rMeas = vMeas / 0.001;
        if (!Number.isFinite(rMeas) || rMeas > 2e7 || rMeas < 0) {
          dmmDisplay = 'OL';
          dmmUnit = 'MΩ';
          dmmNumeric = null;
          dmmOverload = true;
        } else {
          dmmNumeric = rMeas;
          const formatted = formatSI(rMeas, 'Ω', rMeas >= 1000 ? 2 : 1);
          const parts = formatted.split(' ');
          dmmDisplay = parts[0];
          dmmUnit = parts[1] ?? 'Ω';
        }
      }
    }
  }

  // 5. Magnetic field B in mT for Exp 9
  let solenoidFieldMT = 0;
  const primary = components.find((cp) => cp.kind === 'coil_primary');
  if (primary) {
    const coreProps = getCoreProperties(bench.coreMaterial);
    const iDc = Math.abs(dcResult.branchCurrents.get(primary.id) ?? 0);
    const iAcRms = cAbs(fundamentalAC.branchCurrents.get(primary.id) ?? C_ZERO) / Math.SQRT2;
    const iEff = Math.hypot(iDc, iAcRms);
    const bFactor = solenoidFieldFactor(
      primary.meta?.turns ?? 400,
      primary.meta?.lengthMeters ?? 0.12,
      primary.meta?.radiusMeters ?? 0.025,
      bench.probePositionCm / 100
    );
    solenoidFieldMT = bFactor * iEff * 1000 * coreProps.muFactor;
  }

  // 6. Run real-time Fault & Safety Diagnostics
  const faults: LabFault[] = detectLabFaults({
    wires,
    components,
    bench,
    net,
    dcVoltages: dcResult.nodeVoltages,
    psuCurrent: dcResult.psuCurrent,
    inCurrentLimit: dcResult.inCurrentLimit,
    dmmNumeric,
    dmmOverload,
    jackValid: jackCheck.valid,
    ch1Floating,
    ch2Floating,
  });

  const solution: CircuitSolution = {
    stripToNode: net.stripToNode,
    nodeVoltagesDC: dcResult.nodeVoltages,
    nodeVoltagesAC: fundamentalAC.nodeVoltages,
    branchCurrentsDC: dcResult.branchCurrents,
    branchCurrentsAC: fundamentalAC.branchCurrents,
    oscWaveforms: {
      timeSpan,
      ch1: ch1Samples,
      ch2: ch2Samples,
      ch1Vpp: s1.vpp,
      ch2Vpp: s2.vpp,
      ch1Vrms: s1.vrms,
      ch2Vrms: s2.vrms,
      phaseDiffDeg,
      ch1Connected,
      ch2Connected,
      ch1Floating,
      ch2Floating,
    },
    dmmReading: {
      display: dmmDisplay,
      unit: dmmUnit,
      numericValue: dmmNumeric,
      isOverload: dmmOverload,
      isInvalidJack: !jackCheck.valid,
    },
    psuStatus: {
      actualVoltage: dcResult.actualPsuVoltage,
      actualCurrent: dcResult.psuCurrent,
      inCurrentLimit: dcResult.inCurrentLimit,
    },
    lampGlow: dcResult.lampGlow,
    solenoidFieldMT,
    faults,
  };

  return {
    solution,
    nextTransientState: { capVoltages: dcResult.newCapVoltages },
  };
}
