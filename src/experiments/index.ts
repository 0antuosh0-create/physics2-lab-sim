import { exp01Multimeter } from './exp01_multimeter';
import { exp02OhmsLaw } from './exp02_ohms_law';
import { exp03Kirchhoff } from './exp03_kirchhoff';
import { exp04Wheatstone } from './exp04_wheatstone';
import { exp05InternalRes } from './exp05_internal_res';
import { exp06Oscilloscope } from './exp06_oscilloscope';
import { exp07RcTransient } from './exp07_rc_transient';
import { exp08RlcResonance } from './exp08_rlc_resonance';
import { exp09FaradaySolenoid } from './exp09_faraday_solenoid';
import { ExperimentDefinition } from './types';

export const EXPERIMENTS: ExperimentDefinition[] = [
  exp01Multimeter,
  exp02OhmsLaw,
  exp03Kirchhoff,
  exp04Wheatstone,
  exp05InternalRes,
  exp06Oscilloscope,
  exp07RcTransient,
  exp08RlcResonance,
  exp09FaradaySolenoid,
];

export function getExperimentById(id: string): ExperimentDefinition {
  return EXPERIMENTS.find((e) => e.id === id) ?? EXPERIMENTS[0];
}
