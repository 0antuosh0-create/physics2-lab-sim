export type WireColor = 'red' | 'black' | 'yellow' | 'blue' | 'green';

export type PinId = string;
// Breadboard pins:
//   "bb:top+:1" .. "bb:top+:50"
//   "bb:top-:1" .. "bb:top-:50"
//   "bb:bot+:1" .. "bb:bot+:50"
//   "bb:bot-:1" .. "bb:bot-:50"
//   "bb:a1" .. "bb:e63", "bb:f1" .. "bb:j63"
// Instrument pins:
//   "inst:psu_pos", "inst:psu_neg"
//   "inst:fg_out", "inst:fg_gnd"
//   "inst:dmm_v_ohm", "inst:dmm_com", "inst:dmm_ma", "inst:dmm_10a"
//   "inst:osc_ch1_tip", "inst:osc_ch1_gnd", "inst:osc_ch2_tip", "inst:osc_ch2_gnd"

export interface Wire {
  id: string;
  from: PinId;
  to: PinId;
  color: WireColor;
}

export type ComponentKind =
  | 'resistor'
  | 'capacitor'
  | 'electrolytic_capacitor'
  | 'inductor'
  | 'lamp'
  | 'potentiometer' // 2-terminal variable resistor / decade box
  | 'switch_spdt'   // 3-terminal switch: com, a (charge), b (discharge)
  | 'coil_primary'
  | 'coil_secondary';

export interface PlacedComponent {
  id: string;
  kind: ComponentKind;
  label: string;
  /** Value in Ohms, Farads, Henries, etc. */
  value: number;
  /** Pin IDs on breadboard (or virtual bench mounts mapped to breadboard) */
  pins: PinId[];
  /** Optional metadata for specific components */
  meta?: {
    isUnknown?: boolean;
    /** For electrolytic capacitor: pins[0] is positive (+), pins[1] is negative (-) */
    polarized?: boolean;
    /** For SPDT switch: 'a' connects pins[0]-pins[1], 'b' connects pins[0]-pins[2] */
    switchPos?: 'a' | 'b';
    /** For potentiometer / decade box */
    min?: number;
    max?: number;
    step?: number;
    /** For primary/secondary coils in Exp 9 */
    turns?: number;
    lengthMeters?: number;
    radiusMeters?: number;
    /** Nominal resistance for lamp */
    coldResistance?: number;
    /** Display tag */
    displayTag?: string;
  };
}

export type DmmDialMode = 'OFF' | 'V_DC' | 'V_AC' | 'OHM' | 'MA' | 'A10';

export interface DmmState {
  dial: DmmDialMode;
  fuseBlown: boolean;
}

export interface PsuState {
  enabled: boolean;
  voltage: number;       // 0 .. 30 V
  currentLimit: number;  // e.g. 1.0 A
  internalResistance: number; // default ~0.05 Ohm; adjustable in Exp 5
}

export type WaveformType = 'sine' | 'square' | 'triangle';

export interface FunctionGeneratorState {
  enabled: boolean;
  waveform: WaveformType;
  frequency: number; // Hz
  vpp: number;       // Peak-to-peak Volts
  offset: number;    // DC offset Volts
}

export interface OscilloscopeState {
  timeDiv: number;     // seconds per div
  ch1VoltsDiv: number; // volts per div
  ch2VoltsDiv: number; // volts per div
  xyMode: boolean;
  ch1Enabled: boolean;
  ch2Enabled: boolean;
}

export type CoreMaterialType = 'air' | 'silicon_steel' | 'ferrite';
export type BridgeAlloyType = 'manganin' | 'copper';

export interface BenchState {
  psu: PsuState;
  dmm: DmmState;
  fg: FunctionGeneratorState;
  osc: OscilloscopeState;
  /** For Exp 9: axial position x in cm (-10 to +10, 0 = center of solenoid) */
  probePositionCm: number;
  /** Materials Science interactive parameters (optional defaults for full backwards compatibility) */
  coreMaterial?: CoreMaterialType;
  bridgeAlloy?: BridgeAlloyType;
  ambientTempC?: number;
}

export type FaultSeverity = 'critical' | 'warning' | 'info';

export interface LabFault {
  id: string;
  severity: FaultSeverity;
  title: string;
  description: string;
  remediation: string;
}

export interface CircuitSolution {
  /** Mapping from breadboard/instrument stripKey -> canonical node ID */
  stripToNode: Map<string, number>;
  /** Node voltages relative to reference node (DC volts or RMS/peak complex) */
  nodeVoltagesDC: Map<number, number>;
  /** Complex node voltages (peak phasor) for fundamental AC frequency */
  nodeVoltagesAC: Map<number, { re: number; im: number }>;
  /** Component branch currents in Amps (DC or AC peak phasor) */
  branchCurrentsDC: Map<string, number>;
  branchCurrentsAC: Map<string, { re: number; im: number }>;
  /** Harmonic waveform samples for Oscilloscope CH1 & CH2 (200 samples across 2-4 cycles) */
  oscWaveforms: {
    timeSpan: number;
    ch1: number[];
    ch2: number[];
    ch1Vpp: number;
    ch2Vpp: number;
    ch1Vrms: number;
    ch2Vrms: number;
    phaseDiffDeg: number;
    ch1Connected: boolean;
    ch2Connected: boolean;
    ch1Floating: boolean;
    ch2Floating: boolean;
  };
  /** DMM calculated reading */
  dmmReading: {
    display: string;
    unit: string;
    numericValue: number | null;
    isOverload: boolean;
    isInvalidJack: boolean;
  };
  /** PSU calculated output */
  psuStatus: {
    actualVoltage: number;
    actualCurrent: number;
    inCurrentLimit: boolean;
  };
  /** Lamp brightness 0..1 for Exp 2 */
  lampGlow: Map<string, number>;
  /** Magnetic field B in mT for Exp 9 */
  solenoidFieldMT: number;
  /** Detected wiring & safety faults */
  faults: LabFault[];
}
