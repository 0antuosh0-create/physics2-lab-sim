import {
  BenchState,
  CircuitSolution,
  DmmDialMode,
  PlacedComponent,
  PinId,
  Wire,
  WireColor,
} from '../engine/types';

export interface GuidedStep {
  id: string;
  title: string;
  instruction: string;
  fromPin: PinId;
  toPin: PinId;
  recommendedColor: WireColor;
  /** Optional prerequisite action/setting hint (e.g., set DMM dial to OHM) */
  requiredDmmDial?: DmmDialMode;
  requiredPsuEnabled?: boolean;
  requiredFgEnabled?: boolean;
}

export interface ReportColumn {
  key: string;
  label: string;
  unit: string;
}

export interface ReportRow {
  id: string;
  values: Record<string, number | string>;
}

export interface ExperimentDefinition {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  category: 'DC' | 'AC' | 'Transient' | 'Magnetism';
  goal: string;
  theorySummary: string;
  formulas: { label: string; latexText: string }[];
  /** Which bench instruments should be highlighted/expanded on the bench */
  instruments: {
    psu: boolean;
    dmm: boolean;
    fg: boolean;
    osc: boolean;
    solenoidRig?: boolean;
  };
  defaultBench: BenchState;
  /** Pre-mounted components on the breadboard for this lab */
  initialComponents: PlacedComponent[];
  /** Guided step-by-step physical wiring sequence */
  guidedSteps: GuidedStep[];
  /** Preset valid circuit for quick "بارگذاری مدار مرجع" inspection if needed */
  referenceWires: Wire[];
  /** Lab report schema and live capture extractor */
  reportConfig: {
    columns: ReportColumn[];
    xKey: string;
    yKey: string;
    xLabel: string;
    yLabel: string;
    captureRow: (
      bench: BenchState,
      solution: CircuitSolution,
      components: PlacedComponent[],
      elapsedSec: number
    ) => Record<string, number | string>;
    theoreticalCurve?: (
      rows: ReportRow[],
      bench: BenchState,
      components: PlacedComponent[]
    ) => { x: number; y: number }[];
  };
}
