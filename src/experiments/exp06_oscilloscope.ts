import { ExperimentDefinition } from './types';

export const exp06Oscilloscope: ExperimentDefinition = {
  id: 'exp-06',
  number: 6,
  title: 'آزمایش ۶: آشنایی با اسیلوسکوپ و ژنراتور تابع (امواج AC و لیساژو)',
  shortTitle: 'اسیلوسکوپ و لیساژو',
  category: 'AC',
  goal: 'اندازه‌گیری دامنه پیک‌پیک، فرکانس و اختلاف فاز بین دو سیگنال در مدار RC فازساز، و استفاده از حالت X-Y اسیلوسکوپ برای رسم بیضی لیساژو.',
  theorySummary:
    'اسیلوسکوپ دوکاناله امکان مقایسه هم‌زمان موج ورودی (CH1) و خروجی خازن (CH2) را می‌دهد. در مدار RC سری، ولتاژ خازن نسبت به ولتاژ ورودی دارای تأخیر فازی برابر با φ = -arctan(2πfRC) است. در حالت X-Y، برهم‌نهی دو موج هم‌فرکانس یک بیضی لیساژو می‌سازد.',
  formulas: [
    { label: 'اختلاف فاز RC', latexText: 'φ = -arctan(2π f R C)' },
    { label: 'بهره دامنه', latexText: '|V_C / V_in| = 1 / √(1 + (ωRC)²)' },
  ],
  instruments: { psu: false, dmm: true, fg: true, osc: true },
  defaultBench: {
    psu: { enabled: false, voltage: 0, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'V_AC', fuseBlown: false },
    fg: { enabled: true, waveform: 'sine', frequency: 1600, vpp: 10, offset: 0 },
    osc: { timeDiv: 0.0002, ch1VoltsDiv: 2, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: true },
    probePositionCm: 0,
  },
  initialComponents: [
    { id: 'r1', kind: 'resistor', label: 'R', value: 1000, pins: ['bb:e12', 'bb:e24'] },
    { id: 'c1', kind: 'capacitor', label: 'C', value: 1e-7, pins: ['bb:e24', 'bb:e34'] },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'اتصال خروجی ژنراتور تابع به ورودی R',
      instruction: 'فیش قرمز ژنراتور تابع (FG OUT) را به پایه اول مقاومت R (ستون 12) وصل کنید.',
      fromPin: 'inst:fg_out',
      toPin: 'bb:a12',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'اتصال زمین ژنراتور تابع به ریل زمین',
      instruction: 'فیش زمین ژنراتور (FG GND) را به ریل آبی پایین بردبورد متصل کنید.',
      fromPin: 'inst:fg_gnd',
      toPin: 'bb:bot-:6',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'اتصال پایه دوم خازن به زمین',
      instruction: 'پایه دوم خازن C (ستون 34) را به ریل آبی پایین متصل کنید تا مدار بسته شود.',
      fromPin: 'bb:a34',
      toPin: 'bb:bot-:18',
      recommendedColor: 'black',
    },
    {
      id: 's4',
      title: 'اتصال پراب CH1 اسیلوسکوپ به ورودی',
      instruction: 'پراب کانال ۱ (CH1) را به ورودی مدار (ستون 12) ببندید.',
      fromPin: 'inst:osc_ch1_tip',
      toPin: 'bb:b12',
      recommendedColor: 'yellow',
    },
    {
      id: 's5',
      title: 'اتصال گیره زمین CH1 به ریل زمین',
      instruction: 'گیره زمین کانال ۱ (CH1 GND) را به ریل آبی پایین وصل کنید.',
      fromPin: 'inst:osc_ch1_gnd',
      toPin: 'bb:bot-:10',
      recommendedColor: 'black',
    },
    {
      id: 's6',
      title: 'اتصال پراب CH2 به خروجی خازن',
      instruction: 'پراب کانال ۲ (CH2) را به گره بین R و C (ستون 24) متصل کنید.',
      fromPin: 'inst:osc_ch2_tip',
      toPin: 'bb:b24',
      recommendedColor: 'blue',
    },
    {
      id: 's7',
      title: 'اتصال گیره زمین CH2 به همان زمین مشترک',
      instruction: 'گیره زمین کانال ۲ (CH2 GND) را نیز به ریل آبی زمین ببندید، سپس کلید X-Y اسیلوسکوپ را برای دیدن بیضی لیساژو امتحان کنید.',
      fromPin: 'inst:osc_ch2_gnd',
      toPin: 'bb:bot-:24',
      recommendedColor: 'black',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:fg_out', to: 'bb:a12', color: 'red' },
    { id: 'ref-2', from: 'inst:fg_gnd', to: 'bb:bot-:6', color: 'black' },
    { id: 'ref-3', from: 'bb:a34', to: 'bb:bot-:18', color: 'black' },
    { id: 'ref-4', from: 'inst:osc_ch1_tip', to: 'bb:b12', color: 'yellow' },
    { id: 'ref-5', from: 'inst:osc_ch1_gnd', to: 'bb:bot-:10', color: 'black' },
    { id: 'ref-6', from: 'inst:osc_ch2_tip', to: 'bb:b24', color: 'blue' },
    { id: 'ref-7', from: 'inst:osc_ch2_gnd', to: 'bb:bot-:24', color: 'black' },
  ],
  reportConfig: {
    columns: [
      { key: 'freq', label: 'فرکانس (f)', unit: 'Hz' },
      { key: 'vcVpp', label: 'ولتاژ خازن (Vpp)', unit: 'V' },
      { key: 'phaseDeg', label: 'اختلاف فاز (Δφ)', unit: '°' },
    ],
    xKey: 'freq',
    yKey: 'phaseDeg',
    xLabel: 'فرکانس f (Hz)',
    yLabel: 'اختلاف فاز Δφ (درجه)',
    captureRow: (bench, solution) => ({
      freq: bench.fg.frequency,
      vcVpp: Number(solution.oscWaveforms.ch2Vpp.toFixed(2)),
      phaseDeg: Number(Math.abs(solution.oscWaveforms.phaseDiffDeg).toFixed(1)),
    }),
    theoreticalCurve: () => {
      const pts: { x: number; y: number }[] = [];
      for (let f = 200; f <= 8000; f += 300) {
        const phi = (Math.atan(2 * Math.PI * f * 1000 * 1e-7) * 180) / Math.PI;
        pts.push({ x: f, y: phi });
      }
      return pts;
    },
  },
};
