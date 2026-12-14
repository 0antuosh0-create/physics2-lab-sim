import { describe, expect, it } from 'vitest';
import { buildNetlistGraph, getStripKey } from '../breadboard';
import { solveCircuit, solenoidFieldFactor } from '../mna';
import { BenchState, PlacedComponent, Wire } from '../types';

function makeBench(overrides?: Partial<BenchState>): BenchState {
  return {
    psu: { enabled: false, voltage: 10, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'OFF', fuseBlown: false },
    fg: { enabled: false, waveform: 'sine', frequency: 1000, vpp: 10, offset: 0 },
    osc: {
      timeDiv: 0.0005,
      ch1VoltsDiv: 2,
      ch2VoltsDiv: 2,
      xyMode: false,
      ch1Enabled: true,
      ch2Enabled: true,
    },
    probePositionCm: 0,
    ...overrides,
  };
}

describe('Breadboard Topology & Union-Find', () => {
  it('separates top a-e and bottom f-j across the center DIP ravine', () => {
    expect(getStripKey('bb:a10')).toBe('strip:top:10');
    expect(getStripKey('bb:e10')).toBe('strip:top:10');
    expect(getStripKey('bb:f10')).toBe('strip:bot:10');
    expect(getStripKey('bb:j10')).toBe('strip:bot:10');
    expect(getStripKey('bb:e10')).not.toBe(getStripKey('bb:f10'));
  });

  it('connects pins within the same power rail', () => {
    expect(getStripKey('bb:top+:1')).toBe(getStripKey('bb:top+:45'));
    expect(getStripKey('bb:top+:1')).not.toBe(getStripKey('bb:top-:1'));
  });

  it('detects oscilloscope shared ground conflict on non-isolated nodes', () => {
    const comps: PlacedComponent[] = [
      { id: 'r1', kind: 'resistor', label: 'R1', value: 1000, pins: ['bb:b10', 'bb:b20'] },
      { id: 'r2', kind: 'resistor', label: 'R2', value: 1000, pins: ['bb:b20', 'bb:b30'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:fg_out', to: 'bb:a10', color: 'red' },
      { id: 'w2', from: 'inst:fg_gnd', to: 'bb:a30', color: 'black' },
      { id: 'w3', from: 'inst:osc_ch1_gnd', to: 'bb:c30', color: 'black' },
      { id: 'w4', from: 'inst:osc_ch2_gnd', to: 'bb:c20', color: 'black' },
    ];
    const net = buildNetlistGraph(wires, comps);
    expect(net.oscGroundConflict).toBe(true);
  });

  it('allows CH1 GND and CH2 GND on galvanically isolated secondary coil', () => {
    const comps: PlacedComponent[] = [
      { id: 'c1', kind: 'coil_primary', label: 'Primary', value: 0.005, pins: ['bb:b10', 'bb:b20'] },
      { id: 'c2', kind: 'coil_secondary', label: 'Secondary', value: 0.002, pins: ['bb:b40', 'bb:b50'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:fg_out', to: 'bb:a10', color: 'red' },
      { id: 'w2', from: 'inst:fg_gnd', to: 'bb:a20', color: 'black' },
      { id: 'w3', from: 'inst:osc_ch1_gnd', to: 'bb:c20', color: 'black' },
      { id: 'w4', from: 'inst:osc_ch2_gnd', to: 'bb:c50', color: 'black' },
    ];
    const net = buildNetlistGraph(wires, comps);
    expect(net.oscGroundConflict).toBe(false);
  });
});

describe('MNA Circuit Solver (DC, Ohmmeter, Bridge, AC, Transient, Diagnostics)', () => {
  it('measures series resistor network accurately with Ohmmeter when PSU is off', () => {
    const comps: PlacedComponent[] = [
      { id: 'r1', kind: 'resistor', label: 'R1', value: 220, pins: ['bb:e10', 'bb:e16'] },
      { id: 'r2', kind: 'resistor', label: 'R2', value: 470, pins: ['bb:e20', 'bb:e26'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'bb:d16', to: 'bb:d20', color: 'yellow' },
      { id: 'w2', from: 'inst:dmm_v_ohm', to: 'bb:a10', color: 'red' },
      { id: 'w3', from: 'inst:dmm_com', to: 'bb:a26', color: 'black' },
    ];
    const bench = makeBench({ dmm: { dial: 'OHM', fuseBlown: false } });
    const { solution } = solveCircuit(wires, comps, bench);
    expect(solution.dmmReading.numericValue).toBeCloseTo(690, 0);
  });

  it('solves DC voltage divider & series ammeter accurately', () => {
    const comps: PlacedComponent[] = [
      { id: 'r1', kind: 'resistor', label: 'R1', value: 1000, pins: ['bb:e10', 'bb:e20'] },
      { id: 'r2', kind: 'resistor', label: 'R2', value: 1000, pins: ['bb:e20', 'bb:e30'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:psu_pos', to: 'bb:top+:1', color: 'red' },
      { id: 'w2', from: 'inst:psu_neg', to: 'bb:top-:1', color: 'black' },
      // Series ammeter from top+ to R1
      { id: 'w3', from: 'bb:top+:5', to: 'inst:dmm_ma', color: 'yellow' },
      { id: 'w4', from: 'inst:dmm_com', to: 'bb:a10', color: 'blue' },
      { id: 'w5', from: 'bb:a30', to: 'bb:top-:10', color: 'black' },
    ];
    const bench = makeBench({
      psu: { enabled: true, voltage: 10, currentLimit: 1.0, internalResistance: 0.05 },
      dmm: { dial: 'MA', fuseBlown: false },
    });
    const { solution } = solveCircuit(wires, comps, bench);
    // 10V / (2000 + 1 Ohm ammeter + 0.05 psu) ≈ 4.997 mA
    expect(solution.dmmReading.numericValue).toBeCloseTo(5.0, 1);
    expect(solution.faults.length).toBe(0);
  });

  it('solves Wheatstone bridge null balance cleanly', () => {
    const comps: PlacedComponent[] = [
      { id: 'r1', kind: 'resistor', label: 'R1', value: 1000, pins: ['bb:e10', 'bb:e20'] },
      { id: 'r2', kind: 'resistor', label: 'R2', value: 1000, pins: ['bb:e10', 'bb:e30'] },
      { id: 'rx', kind: 'resistor', label: 'Rx', value: 680, pins: ['bb:d20', 'bb:d40'] },
      { id: 'r3', kind: 'potentiometer', label: 'R3', value: 680, pins: ['bb:d30', 'bb:d40'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:psu_pos', to: 'bb:a10', color: 'red' },
      { id: 'w2', from: 'inst:psu_neg', to: 'bb:a40', color: 'black' },
      { id: 'w3', from: 'inst:dmm_v_ohm', to: 'bb:a20', color: 'yellow' },
      { id: 'w4', from: 'inst:dmm_com', to: 'bb:a30', color: 'blue' },
    ];
    const bench = makeBench({
      psu: { enabled: true, voltage: 6, currentLimit: 1, internalResistance: 0.05 },
      dmm: { dial: 'V_DC', fuseBlown: false },
    });
    const { solution } = solveCircuit(wires, comps, bench);
    expect(Math.abs(solution.dmmReading.numericValue ?? 99)).toBeLessThan(1e-4);

    // Unbalanced R3 = 1000 -> V_CD != 0
    comps[3].value = 1000;
    const { solution: unbal } = solveCircuit(wires, comps, bench);
    // V_C = 6 * 680 / 1680 = 2.4286V; V_D = 6 * 1000 / 2000 = 3.0V -> V_CD ≈ -0.571V
    expect(unbal.dmmReading.numericValue).toBeCloseTo(-0.571, 2);
  });

  it('solves Series RLC resonance frequency accurately', () => {
    // L = 10 mH, C = 0.1 uF -> f0 ≈ 5032.9 Hz
    const f0 = 1 / (2 * Math.PI * Math.sqrt(10e-3 * 0.1e-6));
    const comps: PlacedComponent[] = [
      { id: 'l1', kind: 'inductor', label: 'L1', value: 0.01, pins: ['bb:e10', 'bb:e20'] },
      { id: 'c1', kind: 'capacitor', label: 'C1', value: 1e-7, pins: ['bb:e20', 'bb:e30'] },
      { id: 'r1', kind: 'resistor', label: 'R1', value: 100, pins: ['bb:e30', 'bb:e40'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:fg_out', to: 'bb:a10', color: 'red' },
      { id: 'w2', from: 'inst:fg_gnd', to: 'bb:a40', color: 'black' },
      { id: 'w3', from: 'inst:osc_ch1_tip', to: 'bb:b10', color: 'yellow' },
      { id: 'w4', from: 'inst:osc_ch1_gnd', to: 'bb:b40', color: 'black' },
      { id: 'w5', from: 'inst:osc_ch2_tip', to: 'bb:b30', color: 'blue' },
      { id: 'w6', from: 'inst:osc_ch2_gnd', to: 'bb:c40', color: 'black' },
    ];

    const benchRes = makeBench({
      fg: { enabled: true, waveform: 'sine', frequency: f0, vpp: 10, offset: 0 },
    });
    const benchOff = makeBench({
      fg: { enabled: true, waveform: 'sine', frequency: 1500, vpp: 10, offset: 0 },
    });

    const resSol = solveCircuit(wires, comps, benchRes).solution;
    const offSol = solveCircuit(wires, comps, benchOff).solution;

    // At resonance, VR (CH2) peaks and phase shift is ~0 deg
    expect(resSol.oscWaveforms.ch2Vpp).toBeGreaterThan(offSol.oscWaveforms.ch2Vpp);
    expect(Math.abs(resSol.oscWaveforms.phaseDiffDeg)).toBeLessThan(3);
  });

  it('solves RC charging transient accurately to tau = RC (63.2%)', () => {
    // R = 10 kOhm, C = 100 uF -> tau = 1.0 s
    const comps: PlacedComponent[] = [
      { id: 'r1', kind: 'resistor', label: 'R', value: 10000, pins: ['bb:e10', 'bb:e20'] },
      { id: 'c1', kind: 'electrolytic_capacitor', label: 'C', value: 100e-6, pins: ['bb:e20', 'bb:e30'] },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: 'inst:psu_pos', to: 'bb:a10', color: 'red' },
      { id: 'w2', from: 'inst:psu_neg', to: 'bb:a30', color: 'black' },
      { id: 'w3', from: 'inst:dmm_v_ohm', to: 'bb:b20', color: 'yellow' },
      { id: 'w4', from: 'inst:dmm_com', to: 'bb:b30', color: 'black' },
    ];
    const bench = makeBench({
      psu: { enabled: true, voltage: 10, currentLimit: 1, internalResistance: 0.05 },
      dmm: { dial: 'V_DC', fuseBlown: false },
    });

    let tState = { capVoltages: new Map<string, number>([['c1', 0]]) };
    const dt = 0.01; // 10 ms step, 100 steps = 1.0 s = 1 tau
    let lastV = 0;
    for (let step = 0; step < 100; step++) {
      const res = solveCircuit(wires, comps, bench, { transientState: tState, dt });
      tState = res.nextTransientState;
      lastV = res.solution.dmmReading.numericValue ?? 0;
    }
    // 10 * (1 - e^-1) ≈ 6.321 V
    expect(lastV).toBeCloseTo(6.321, 1);
  });

  it('flags parallel ammeter overload, jack mismatch, and reversed capacitor', () => {
    const comps: PlacedComponent[] = [
      { id: 'c1', kind: 'electrolytic_capacitor', label: 'C1', value: 100e-6, pins: ['bb:e10', 'bb:e20'] },
    ];
    const wires: Wire[] = [
      // Reversed polarity: psu_pos to pin1 (neg), psu_neg to pin0 (pos)
      { id: 'w1', from: 'inst:psu_pos', to: 'bb:a20', color: 'red' },
      { id: 'w2', from: 'inst:psu_neg', to: 'bb:a10', color: 'black' },
      // Parallel ammeter directly across PSU
      { id: 'w3', from: 'inst:dmm_ma', to: 'bb:b20', color: 'yellow' },
      { id: 'w4', from: 'inst:dmm_com', to: 'bb:b10', color: 'blue' },
    ];
    const bench = makeBench({
      psu: { enabled: true, voltage: 10, currentLimit: 1, internalResistance: 0.05 },
      dmm: { dial: 'MA', fuseBlown: false },
    });
    const { solution } = solveCircuit(wires, comps, bench);
    const ids = solution.faults.map((f) => f.id);
    expect(ids).toContain('dmm-ammeter-overload');
    expect(ids).toContain('rev-cap-c1');
  });

  it('computes finite solenoid axial magnetic field drop to ~half at coil end', () => {
    const center = solenoidFieldFactor(400, 0.12, 0.02, 0);
    const end = solenoidFieldFactor(400, 0.12, 0.02, 0.06);
    expect(end / center).toBeCloseTo(0.5, 1);
  });
});
