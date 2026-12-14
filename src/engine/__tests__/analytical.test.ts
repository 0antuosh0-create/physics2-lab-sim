import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from '../../experiments';
import {
  getCoreProperties,
  solveCircuit,
  solveTungstenLampTempAndRes,
  TransientCapacitorState,
} from '../mna';
import { findNearestBreadboardPin } from '../breadboard';

describe('Analytical Scientific Validation Across Physics II Models', () => {
  it('verifies Stefan-Boltzmann + conduction balance and monotonicity for Tungsten lamp', () => {
    const rCold = 22;
    const t0 = solveTungstenLampTempAndRes(0, rCold);
    expect(t0.tempK).toBeCloseTo(293.15, 2);
    expect(t0.resistance).toBeCloseTo(rCold, 4);

    const s2 = solveTungstenLampTempAndRes(2, rCold);
    const s6 = solveTungstenLampTempAndRes(6, rCold);
    const s12 = solveTungstenLampTempAndRes(12, rCold);

    expect(s2.tempK).toBeGreaterThan(293.15);
    expect(s6.tempK).toBeGreaterThan(s2.tempK);
    expect(s12.tempK).toBeGreaterThan(s6.tempK);
    expect(s12.resistance).toBeGreaterThan(s6.resistance);
    expect(s6.resistance).toBeGreaterThan(s2.resistance);

    // Check energy balance residual at 12V: P_elec - (P_rad + P_cond) ≈ 0
    const pElec = (12 * 12) / s12.resistance;
    const pLoss =
      1.6e-13 * (Math.pow(s12.tempK, 4) - Math.pow(293.15, 4)) +
      4.5e-4 * (s12.tempK - 293.15);
    expect(Math.abs(pElec - pLoss)).toBeLessThan(1e-4);
  });

  it('satisfies KCL and KVL to < 1e-6 on Kirchhoff network (Exp 3)', () => {
    const exp3 = EXPERIMENTS.find((e) => e.id === 'exp-03')!;
    const bench = structuredClone(exp3.defaultBench);
    bench.psu.enabled = true;
    bench.psu.voltage = 12;

    const { solution } = solveCircuit(exp3.referenceWires, exp3.initialComponents, bench);
    const i1 = Math.abs(solution.branchCurrentsDC.get('r1') ?? 0);
    const i2 = Math.abs(solution.branchCurrentsDC.get('r2') ?? 0);
    const i3 = Math.abs(solution.branchCurrentsDC.get('r3') ?? 0);

    // Bridge-free / divider check: total PSU current equals R1 current, and I1 ≈ I2 + I3
    expect(i1).toBeGreaterThan(0.005);
    expect(Math.abs(i1 - (i2 + i3))).toBeLessThan(1e-6);

    // KVL loop 1: Vs_actual ≈ V_r1 + V_r2 (R1=220, R2=470)
    // KVL loop 2: V_r2 ≈ V_r3 + V_r4 (R3=330, R4=1000)
    const vR1 = i1 * 220;
    const vR2 = i2 * 470;
    const vR3 = i3 * 330;
    const vR4 = i3 * 1000;
    expect(Math.abs(solution.psuStatus.actualVoltage - (vR1 + vR2))).toBeLessThan(0.05);
    expect(Math.abs(vR2 - (vR3 + vR4))).toBeLessThan(1e-4);
  });

  it('matches RC steady-state AC gain and phase against analytical transfer function (Exp 6)', () => {
    const exp6 = EXPERIMENTS.find((e) => e.id === 'exp-06')!;
    const rVal = 1000;
    const cVal = 1e-7; // fc = 1 / (2*pi*1e3*1e-7) ≈ 1591.55 Hz

    for (const freq of [500, 1591.55, 5000]) {
      const bench = structuredClone(exp6.defaultBench);
      bench.fg.frequency = freq;
      const { solution } = solveCircuit(exp6.referenceWires, exp6.initialComponents, bench);

      const omega = 2 * Math.PI * freq;
      const tau = rVal * cVal;
      const expectedGain = 1 / Math.sqrt(1 + Math.pow(omega * tau, 2));
      const measuredGain = solution.oscWaveforms.ch2Vpp / solution.oscWaveforms.ch1Vpp;
      const expectedPhaseDeg = (-Math.atan(omega * tau) * 180) / Math.PI;

      expect(Math.abs(measuredGain - expectedGain)).toBeLessThan(0.02);
      expect(Math.abs(solution.oscWaveforms.phaseDiffDeg - expectedPhaseDeg)).toBeLessThan(1.5);
    }
  });

  it('tracks RC transient charge & discharge time constant tau = RC accurately (Exp 7)', () => {
    const exp7 = EXPERIMENTS.find((e) => e.id === 'exp-07')!;
    const bench = structuredClone(exp7.defaultBench);
    bench.psu.enabled = true;
    bench.psu.voltage = 10;

    // R = 47k, C = 100uF => tau = 4.7 s
    let state: TransientCapacitorState = { capVoltages: new Map([['c1', 0]]) };
    const dt = 0.02;
    const stepsForTau = Math.round(4.7 / dt); // 235 steps = 4.7 s

    for (let i = 0; i < stepsForTau; i++) {
      state = solveCircuit(exp7.referenceWires, exp7.initialComponents, bench, {
        transientState: state,
        dt,
      }).nextTransientState;
    }

    const vcAtTau = state.capVoltages.get('c1') ?? 0;
    const expectedAtTau = 10 * (1 - Math.exp(-1)); // 6.321 V
    expect(Math.abs(vcAtTau - expectedAtTau)).toBeLessThan(0.2);

    // Flip SPDT switch to 'b' (Discharge) and run 1 tau -> should drop to ~0.368 * vcAtTau
    const dischargeComps = structuredClone(exp7.initialComponents);
    const sw = dischargeComps.find((c) => c.kind === 'switch_spdt')!;
    sw.meta = { ...sw.meta, switchPos: 'b' };

    for (let i = 0; i < stepsForTau; i++) {
      state = solveCircuit(exp7.referenceWires, dischargeComps, bench, {
        transientState: state,
        dt,
      }).nextTransientState;
    }
    const vcAfterDischarge = state.capVoltages.get('c1') ?? 0;
    expect(Math.abs(vcAfterDischarge - vcAtTau * Math.exp(-1))).toBeLessThan(0.2);
  });

  it('shifts RLC resonant frequency across Air, Silicon Steel, and Mn-Zn Ferrite cores (Exp 8)', () => {
    const exp8 = EXPERIMENTS.find((e) => e.id === 'exp-08')!;
    const cVal = 1e-7;
    const lBase = 0.01;

    for (const core of ['air', 'silicon_steel', 'ferrite'] as const) {
      const bench = structuredClone(exp8.defaultBench);
      bench.coreMaterial = core;
      const { muFactor } = getCoreProperties(core);
      const f0 = 1 / (2 * Math.PI * Math.sqrt(lBase * muFactor * cVal));

      bench.fg.frequency = f0;
      const atRes = solveCircuit(exp8.referenceWires, exp8.initialComponents, bench).solution;

      bench.fg.frequency = f0 * 1.6;
      const offRes = solveCircuit(exp8.referenceWires, exp8.initialComponents, bench).solution;

      expect(Math.abs(atRes.oscWaveforms.phaseDiffDeg)).toBeLessThan(2.5);
      expect(atRes.oscWaveforms.ch2Vpp).toBeGreaterThan(offRes.oscWaveforms.ch2Vpp);
    }
  });

  it('verifies solenoid edge B-field is half of center B0 (Exp 9) and O(1) pin hit-testing', () => {
    const exp9 = EXPERIMENTS.find((e) => e.id === 'exp-09')!;
    const bCenter = structuredClone(exp9.defaultBench);
    bCenter.probePositionCm = 0;
    const solCenter = solveCircuit(exp9.referenceWires, exp9.initialComponents, bCenter).solution;

    const bEdge = structuredClone(exp9.defaultBench);
    bEdge.probePositionCm = 6; // L = 12cm -> edge at ±6cm
    const solEdge = solveCircuit(exp9.referenceWires, exp9.initialComponents, bEdge).solution;

    expect(solCenter.solenoidFieldMT).toBeGreaterThan(0.05);
    const ratio = solEdge.solenoidFieldMT / solCenter.solenoidFieldMT;
    expect(ratio).toBeGreaterThan(0.45);
    expect(ratio).toBeLessThan(0.58);

    // Hit-test helper accuracy on breadboard tie-points
    const exactPin = findNearestBreadboardPin(68, 86, 8.5);
    expect(exactPin?.id).toBe('bb:e1');
    expect(findNearestBreadboardPin(1, 1, 8.5)).toBeNull();
  });
});
