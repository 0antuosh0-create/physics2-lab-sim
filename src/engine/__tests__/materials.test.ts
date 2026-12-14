import { describe, expect, it } from 'vitest';
import { EXPERIMENTS } from '../../experiments';
import { solveCircuit } from '../mna';

describe('Materials Engineering & Metallurgy Physics Integration', () => {
  it('models Matthiessen rule thermal drift in Copper vs Manganin Wheatstone bridge', () => {
    const exp4 = EXPERIMENTS[3];
    const comps = structuredClone(exp4.initialComponents);
    comps[3].value = 680; // Balanced at 20C

    const manganinHot = structuredClone(exp4.defaultBench);
    manganinHot.bridgeAlloy = 'manganin';
    manganinHot.ambientTempC = 80;

    const copperHot = structuredClone(exp4.defaultBench);
    copperHot.bridgeAlloy = 'copper';
    copperHot.ambientTempC = 80;

    const solMang = solveCircuit(exp4.referenceWires, comps, manganinHot).solution;
    const solCu = solveCircuit(exp4.referenceWires, comps, copperHot).solution;

    // Manganin stays virtually balanced (< 1 mV) at 80°C due to rho_R >> rho_L(T)
    expect(Math.abs(solMang.dmmReading.numericValue ?? 99)).toBeLessThan(0.002);
    // Copper drifts significantly out of balance (> 0.2 V) at 80°C
    expect(Math.abs(solCu.dmmReading.numericValue ?? 0)).toBeGreaterThan(0.2);
  });

  it('models soft magnetic core permeability and eddy-current loss in Faraday solenoid', () => {
    const exp9 = EXPERIMENTS[8];
    const airBench = structuredClone(exp9.defaultBench);
    airBench.coreMaterial = 'air';

    const steelBench = structuredClone(exp9.defaultBench);
    steelBench.coreMaterial = 'silicon_steel';

    const ferriteBench = structuredClone(exp9.defaultBench);
    ferriteBench.coreMaterial = 'ferrite';

    const solAir = solveCircuit(exp9.referenceWires, exp9.initialComponents, airBench).solution;
    const solSteel = solveCircuit(exp9.referenceWires, exp9.initialComponents, steelBench).solution;
    const solFerrite = solveCircuit(exp9.referenceWires, exp9.initialComponents, ferriteBench).solution;

    expect(solSteel.solenoidFieldMT).toBeGreaterThan(solAir.solenoidFieldMT);
    expect(solFerrite.solenoidFieldMT).toBeGreaterThan(solSteel.solenoidFieldMT);
    expect(solFerrite.oscWaveforms.ch2Vpp).toBeGreaterThan(solAir.oscWaveforms.ch2Vpp);
  });
});
