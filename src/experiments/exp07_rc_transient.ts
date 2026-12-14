import { ExperimentDefinition } from './types';

export const exp07RcTransient: ExperimentDefinition = {
  id: 'exp-07',
  number: 7,
  title: 'آزمایش ۷: شارژ و دشارژ خازن در مدار RC و تعیین ثابت زمانی τ',
  shortTitle: 'شارژ و دشارژ خازن RC',
  category: 'Transient',
  goal: 'ثبت منحنی زمانی ولتاژ خازن الکترولیتی در حالت‌های شارژ و دشارژ، رعایت قطبیت صحیح خازن، و اندازه‌گیری ثابت زمانی مدار (τ = R·C).',
  theorySummary:
    'در مدار RC سری متصل به منبع ولتاژ V0، ولتاژ خازن به صورت نمایی طبق رابطه Vc(t) = V0(1 - e^(-t/RC)) شارژ می‌شود. در لحظه t = τ = RC ولتاژ خازن به ۶۳/۲ درصد مقدار نهایی می‌رسد. با تغییر کلید به حالت دشارژ، خازن طبق رابطه Vc(t) = V0·e^(-t/RC) تخلیه می‌شود.',
  formulas: [
    { label: 'ثابت زمانی', latexText: 'τ = R × C = 47kΩ × 100μF = 4.7 s' },
    { label: 'شارژ خازن', latexText: 'Vc(t) = V0 (1 - e^(-t/τ))' },
    { label: 'دشارژ خازن', latexText: 'Vc(t) = V0 e^(-t/τ)' },
  ],
  instruments: { psu: true, dmm: true, fg: false, osc: true },
  defaultBench: {
    psu: { enabled: true, voltage: 10, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'V_DC', fuseBlown: false },
    fg: { enabled: false, waveform: 'sine', frequency: 1000, vpp: 5, offset: 0 },
    osc: { timeDiv: 1.0, ch1VoltsDiv: 2, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: false },
    probePositionCm: 0,
  },
  initialComponents: [
    {
      id: 'sw1',
      kind: 'switch_spdt',
      label: 'کلید شارژ/دشارژ',
      value: 0,
      pins: ['bb:e14', 'bb:e8', 'bb:e20'],
      meta: { switchPos: 'a' },
    },
    { id: 'r1', kind: 'resistor', label: 'R', value: 47000, pins: ['bb:c14', 'bb:c28'] },
    {
      id: 'c1',
      kind: 'electrolytic_capacitor',
      label: 'C',
      value: 100e-6,
      pins: ['bb:c28', 'bb:c38'],
      meta: { polarized: true },
    },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'تغذیه ریل مثبت بردبورد',
      instruction: 'فیش PSU + را به ریل قرمز بالای بردبورد متصل کنید.',
      fromPin: 'inst:psu_pos',
      toPin: 'bb:top+:2',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'تغذیه ریل زمین بردبورد',
      instruction: 'فیش PSU - را به ریل آبی بالای بردبورد متصل کنید.',
      fromPin: 'inst:psu_neg',
      toPin: 'bb:top-:2',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'اتصال پایه شارژ کلید به مثبت منبع',
      instruction: 'ریل مثبت را به پایه چپ کلید دوحالته (ستون 8، حالت شارژ) وصل کنید.',
      fromPin: 'bb:top+:6',
      toPin: 'bb:a8',
      recommendedColor: 'red',
    },
    {
      id: 's4',
      title: 'اتصال پایه دشارژ کلید به زمین',
      instruction: 'پایه راست کلید دوحالته (ستون 20، حالت دشارژ) را به ریل منفی متصل کنید.',
      fromPin: 'bb:a20',
      toPin: 'bb:top-:10',
      recommendedColor: 'black',
    },
    {
      id: 's5',
      title: 'اتصال پایه منفی (-) خازن به زمین',
      instruction: 'پایه منفی خازن الکترولیتی (نوار سفید در ستون 38) را به ریل منفی ببندید. (توجه به قطبیت خازن ضروری است!)',
      fromPin: 'bb:a38',
      toPin: 'bb:top-:20',
      recommendedColor: 'black',
    },
    {
      id: 's6',
      title: 'پایش ولتاژ خازن با CH1 اسیلوسکوپ',
      instruction: 'پراب CH1 اسیلوسکوپ را به پایه مثبت (+) خازن (ستون 28) وصل کنید.',
      fromPin: 'inst:osc_ch1_tip',
      toPin: 'bb:a28',
      recommendedColor: 'yellow',
    },
    {
      id: 's7',
      title: 'اتصال گیره زمین CH1 و ثبت زمان شارژ/دشارژ',
      instruction: 'گیره CH1 GND را به ریل منفی وصل کنید. همچنین با کلیک روی بدنه کلید روی بردبورد می‌توانید بین حالت شارژ و دشارژ جابه‌جا شوید.',
      fromPin: 'inst:osc_ch1_gnd',
      toPin: 'bb:top-:25',
      recommendedColor: 'black',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:psu_pos', to: 'bb:top+:2', color: 'red' },
    { id: 'ref-2', from: 'inst:psu_neg', to: 'bb:top-:2', color: 'black' },
    { id: 'ref-3', from: 'bb:top+:6', to: 'bb:a8', color: 'red' },
    { id: 'ref-4', from: 'bb:a20', to: 'bb:top-:10', color: 'black' },
    { id: 'ref-5', from: 'bb:a38', to: 'bb:top-:20', color: 'black' },
    { id: 'ref-6', from: 'inst:osc_ch1_tip', to: 'bb:a28', color: 'yellow' },
    { id: 'ref-7', from: 'inst:osc_ch1_gnd', to: 'bb:top-:25', color: 'black' },
    { id: 'ref-8', from: 'inst:dmm_v_ohm', to: 'bb:b28', color: 'blue' },
    { id: 'ref-9', from: 'inst:dmm_com', to: 'bb:top-:28', color: 'black' },
  ],
  reportConfig: {
    columns: [
      { key: 'timeSec', label: 'زمان (t)', unit: 's' },
      { key: 'vc', label: 'ولتاژ خازن Vc(t)', unit: 'V' },
    ],
    xKey: 'timeSec',
    yKey: 'vc',
    xLabel: 'زمان t (s)',
    yLabel: 'ولتاژ خازن Vc (V)',
    captureRow: (_bench, solution, _components, elapsedSec) => {
      const vc = solution.oscWaveforms.ch1Connected
        ? solution.oscWaveforms.ch1[solution.oscWaveforms.ch1.length - 1] ?? 0
        : solution.dmmReading.numericValue ?? 0;
      return {
        timeSec: Number(elapsedSec.toFixed(2)),
        vc: Number(vc.toFixed(3)),
      };
    },
    theoreticalCurve: (rows, bench, components) => {
      const maxT = Math.max(...rows.map((r) => Number(r.values.timeSec) || 0), 12);
      const pts: { x: number; y: number }[] = [];
      const rVal = components.find((c) => c.id === 'r1')?.value ?? 47000;
      const cVal = components.find((c) => c.id === 'c1')?.value ?? 100e-6;
      const tau = Math.max(0.01, rVal * cVal);
      const swPos = components.find((c) => c.id === 'sw1')?.meta?.switchPos ?? 'a';
      const v0 = bench.psu.voltage;
      for (let t = 0; t <= maxT; t += maxT / 30) {
        const y = swPos === 'a' ? v0 * (1 - Math.exp(-t / tau)) : v0 * Math.exp(-t / tau);
        pts.push({ x: t, y });
      }
      return pts;
    },
  },
};
