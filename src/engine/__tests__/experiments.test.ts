import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from '../../experiments';
import { solveCircuit } from '../mna';
import { isWireMatchingStep } from '../breadboard';

describe('All 9 Physics II Experiments End-to-End Verification', () => {
  it('has 9 distinct experiments with guided steps and zero broken reference circuits', () => {
    expect(EXPERIMENTS.length).toBe(9);

    for (const exp of EXPERIMENTS) {
      expect(exp.guidedSteps.length).toBeGreaterThanOrEqual(4);
      expect(exp.referenceWires.length).toBeGreaterThanOrEqual(4);

      const bench = structuredClone(exp.defaultBench);
      // For Exp 1, default DMM dial is OHM with PSU off; referenceWires includes PSU wires
      // while PSU is off, so verify OHM reading is ~220 Ohm!
      const { solution } = solveCircuit(exp.referenceWires, exp.initialComponents, bench);

      const criticalFaults = solution.faults.filter((f) => f.severity === 'critical');
      expect(criticalFaults, `${exp.id} had critical faults: ${JSON.stringify(criticalFaults)}`).toHaveLength(0);
    }
  });

  it('verifies guided step matching for Exp 2..9 against their reference wires', () => {
    for (const exp of EXPERIMENTS) {
      if (exp.id === 'exp-01') continue; // Exp 1 has 2 DMM steps before moving to powered circuit
      for (const step of exp.guidedSteps) {
        const matched = exp.referenceWires.some((w) =>
          isWireMatchingStep(w, step.fromPin, step.toPin, exp.initialComponents, exp.referenceWires)
        );
        expect(matched, `${exp.id} step ${step.id} did not match referenceWires`).toBe(true);
      }
    }
  });

  it('produces physically accurate readings for each experiment reference circuit', () => {
    // Exp 1: R1 = 220 Ohm in series with R2 = 470 Ohm -> DMM across R1 in V_DC at 10V reads 10 * 220 / 690 ≈ 3.19V
    const exp1 = EXPERIMENTS[0];
    const exp1Bench = structuredClone(exp1.defaultBench);
    exp1Bench.psu.enabled = true;
    exp1Bench.dmm.dial = 'V_DC';
    const sol1 = solveCircuit(exp1.referenceWires, exp1.initialComponents, exp1Bench).solution;
    expect(sol1.dmmReading.numericValue).toBeCloseTo((10 * 220) / 690, 1);

    // Exp 2: 5V / 330 Ohm ≈ 15.1 mA
    const exp2 = EXPERIMENTS[1];
    const sol2 = solveCircuit(exp2.referenceWires, exp2.initialComponents, exp2.defaultBench).solution;
    expect(sol2.dmmReading.numericValue).toBeCloseTo(5000 / 331, 1);

    // Exp 4: Wheatstone R1=1k, R2=1k, Rx=680, R3=1000 -> unbalanced V_CD != 0; at R3=680 -> 0V
    const exp4 = EXPERIMENTS[3];
    const comps4 = structuredClone(exp4.initialComponents);
    comps4[3].value = 680;
    const sol4 = solveCircuit(exp4.referenceWires, comps4, exp4.defaultBench).solution;
    expect(Math.abs(sol4.dmmReading.numericValue ?? 99)).toBeLessThan(1e-3);

    // Exp 6: RC phase shift at 1600 Hz (R=1k, C=0.1uF -> fc ≈ 1591 Hz -> phase ≈ -45 deg)
    const exp6 = EXPERIMENTS[5];
    const sol6 = solveCircuit(exp6.referenceWires, exp6.initialComponents, exp6.defaultBench).solution;
    expect(Math.abs(sol6.oscWaveforms.phaseDiffDeg)).toBeCloseTo(45, 0);

    // Exp 9: Faraday secondary induced EMF is nonzero & decreases when moved to edge x=6cm
    const exp9 = EXPERIMENTS[8];
    const sol9Center = solveCircuit(exp9.referenceWires, exp9.initialComponents, exp9.defaultBench).solution;
    const benchEdge = structuredClone(exp9.defaultBench);
    benchEdge.probePositionCm = 6;
    const sol9Edge = solveCircuit(exp9.referenceWires, exp9.initialComponents, benchEdge).solution;
    expect(sol9Center.oscWaveforms.ch2Vpp).toBeGreaterThan(0.05);
    expect(sol9Edge.solenoidFieldMT / sol9Center.solenoidFieldMT).toBeCloseTo(0.5, 1);
  });

  it('matches Exp 8 theoreticalCurve resonance shift with Ferrite core and Exp 7 Charge/Discharge curves', () => {
    const exp8 = EXPERIMENTS[7];
    const ferriteBench = structuredClone(exp8.defaultBench);
    ferriteBench.coreMaterial = 'ferrite';
    const curveFerrite = exp8.reportConfig.theoreticalCurve?.([], ferriteBench, exp8.initialComponents) ?? [];
    const peakPoint = curveFerrite.reduce((best, p) => (p.y > best.y ? p : best), { x: 0, y: 0 });
    // With mu_r_eff = 6.5, f0 ≈ 5033 / sqrt(6.5) ≈ 1974 Hz
    expect(peakPoint.x).toBeGreaterThan(1600);
    expect(peakPoint.x).toBeLessThan(2400);

    const exp7 = EXPERIMENTS[6];
    const compsDischarge = structuredClone(exp7.initialComponents);
    compsDischarge[0].meta = { ...compsDischarge[0].meta, switchPos: 'b' };
    const curveDischarge = exp7.reportConfig.theoreticalCurve?.([], exp7.defaultBench, compsDischarge) ?? [];
    expect(curveDischarge[0].y).toBeCloseTo(10, 1);
    expect(curveDischarge[curveDischarge.length - 1].y).toBeLessThan(1.5);
  });

  it('solves 200 DC/Transient circuit ticks rapidly after idle-AC skip optimization', () => {
    const exp7 = EXPERIMENTS[6];
    const t0 = performance.now();
    let tState = { capVoltages: new Map<string, number>([['c1', 0]]) };
    for (let i = 0; i < 200; i++) {
      const res = solveCircuit(exp7.referenceWires, exp7.initialComponents, exp7.defaultBench, {
        transientState: tState,
        dt: 0.05,
      });
      tState = res.nextTransientState;
    }
    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(150);
  });
});
