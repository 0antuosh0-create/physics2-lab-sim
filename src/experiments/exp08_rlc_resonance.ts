import { ExperimentDefinition } from './types';
import { getCoreProperties } from '../engine/mna';

export const exp08RlcResonance: ExperimentDefinition = {
  id: 'exp-08',
  number: 8,
  title: 'آزمایش ۸: مدار RLC سری در جریان متناوب و پدیده تشدید (رزونانس)',
  shortTitle: 'مدار RLC و تشدید',
  category: 'AC',
  goal: 'بررسی تغییرات جریان مدار بر حسب فرکانس ژنراتور تابع، یافتن فرکانس تشدید تجربی (f0 ≈ 5.03 kHz) و مشاهده هم‌فاز شدن جریان با ولتاژ ورودی در نقطه رزونانس.',
  theorySummary:
    'در مدار RLC سری، امپدانس کل برابر Z = √(R² + (XL - XC)²) است. در فرکانس تشدید f0 = 1/(2π√LC)، راکتانس القایی و خازنی یکدیگر را خنثی می‌کنند (XL = XC)، امپدانس به حداقل مقدار (R) می‌رسد، جریان بیشینه شده و اختلاف فاز میان ولتاژ ورودی و جریان صفر می‌شود. با قرار دادن R در سمت زمین، ولتاژ دو سر آن (V_R) مستقیماً نماینده جریان مدار است.',
  formulas: [
    { label: 'فرکانس تشدید', latexText: 'f0 = 1 / (2π √(LC)) ≈ 5.03 kHz' },
    { label: 'امپدانس سری', latexText: 'Z = √(R² + (ωL - 1/ωC)²)' },
    { label: 'ضریب کیفیت', latexText: 'Q = (1/R) √(L/C)' },
  ],
  instruments: { psu: false, dmm: false, fg: true, osc: true },
  defaultBench: {
    psu: { enabled: false, voltage: 0, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'OFF', fuseBlown: false },
    fg: { enabled: true, waveform: 'sine', frequency: 3000, vpp: 10, offset: 0 },
    osc: { timeDiv: 0.0001, ch1VoltsDiv: 2, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: true },
    probePositionCm: 0,
  },
  initialComponents: [
    { id: 'l1', kind: 'inductor', label: 'L', value: 0.01, pins: ['bb:e10', 'bb:e20'] },
    { id: 'c1', kind: 'capacitor', label: 'C', value: 1e-7, pins: ['bb:e20', 'bb:e30'] },
    { id: 'r1', kind: 'resistor', label: 'R', value: 100, pins: ['bb:e30', 'bb:e40'] },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'اتصال خروجی ژنراتور به ورودی سلف L',
      instruction: 'فیش FG OUT را به پایه اول سلف 10 mH (ستون 10) متصل کنید.',
      fromPin: 'inst:fg_out',
      toPin: 'bb:a10',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'اتصال زمین ژنراتور به ریل زمین',
      instruction: 'فیش FG GND را به ریل آبی پایین بردبورد متصل کنید.',
      fromPin: 'inst:fg_gnd',
      toPin: 'bb:bot-:6',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'بستن شاخه RLC از مقاومت R به زمین',
      instruction: 'پایه دوم مقاومت 100 Ω (ستون 40) را به ریل آبی پایین متصل کنید.',
      fromPin: 'bb:a40',
      toPin: 'bb:bot-:22',
      recommendedColor: 'black',
    },
    {
      id: 's4',
      title: 'پایش ولتاژ ورودی با کانال ۱',
      instruction: 'پراب CH1 اسیلوسکوپ را به ورودی مدار (ستون 10) ببندید.',
      fromPin: 'inst:osc_ch1_tip',
      toPin: 'bb:b10',
      recommendedColor: 'yellow',
    },
    {
      id: 's5',
      title: 'اتصال گیره زمین CH1 به زمین مشترک',
      instruction: 'گیره CH1 GND را به ریل آبی پایین وصل کنید.',
      fromPin: 'inst:osc_ch1_gnd',
      toPin: 'bb:bot-:12',
      recommendedColor: 'black',
    },
    {
      id: 's6',
      title: 'پایش ولتاژ مقاومت (معادل جریان) با کانال ۲',
      instruction: 'پراب CH2 را به سر بالای مقاومت R (ستون 30، بین C و R) ببندید تا شکل‌موج متناسب با جریان (V_R = I·R) دیده شود.',
      fromPin: 'inst:osc_ch2_tip',
      toPin: 'bb:b30',
      recommendedColor: 'blue',
    },
    {
      id: 's7',
      title: 'اتصال گیره زمین CH2 به زمین مشترک',
      instruction: 'گیره CH2 GND را به همان ریل زمین ببندید. سپس فرکانس را از 2 kHz تا 9 kHz تغییر دهید و در نقطه هم‌فازی (5 kHz) اوج دامنه CH2 را ثبت کنید.',
      fromPin: 'inst:osc_ch2_gnd',
      toPin: 'bb:bot-:26',
      recommendedColor: 'black',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:fg_out', to: 'bb:a10', color: 'red' },
    { id: 'ref-2', from: 'inst:fg_gnd', to: 'bb:bot-:6', color: 'black' },
    { id: 'ref-3', from: 'bb:a40', to: 'bb:bot-:22', color: 'black' },
    { id: 'ref-4', from: 'inst:osc_ch1_tip', to: 'bb:b10', color: 'yellow' },
    { id: 'ref-5', from: 'inst:osc_ch1_gnd', to: 'bb:bot-:12', color: 'black' },
    { id: 'ref-6', from: 'inst:osc_ch2_tip', to: 'bb:b30', color: 'blue' },
    { id: 'ref-7', from: 'inst:osc_ch2_gnd', to: 'bb:bot-:26', color: 'black' },
  ],
  reportConfig: {
    columns: [
      { key: 'freq', label: 'فرکانس (f)', unit: 'Hz' },
      { key: 'vrVpp', label: 'ولتاژ مقاومت V_R (Vpp)', unit: 'V' },
      { key: 'iPeakMa', label: 'جریان پیک I = V_R / 2R', unit: 'mA' },
    ],
    xKey: 'freq',
    yKey: 'iPeakMa',
    xLabel: 'فرکانس f (Hz)',
    yLabel: 'جریان پیک I (mA)',
    captureRow: (bench, solution) => {
      const vrVpp = solution.oscWaveforms.ch2Vpp;
      const iPeakMa = (vrVpp / 2 / 100) * 1000;
      return {
        freq: bench.fg.frequency,
        vrVpp: Number(vrVpp.toFixed(2)),
        iPeakMa: Number(iPeakMa.toFixed(2)),
      };
    },
    theoreticalCurve: (_rows, bench) => {
      const pts: { x: number; y: number }[] = [];
      const { muFactor, coreLossOhm } = getCoreProperties(bench.coreMaterial);
      const L = 0.01 * muFactor;
      const C = 1e-7;
      const RTotal = 100 + 5 + coreLossOhm + 10; // R + rL + core loss + FG 10 Ohm
      const vp = bench.fg.vpp / 2;
      for (let f = 800; f <= 9500; f += 200) {
        const w = 2 * Math.PI * f;
        const z = Math.hypot(RTotal, w * L - 1 / (w * C));
        pts.push({ x: f, y: (vp / z) * 1000 });
      }
      return pts;
    },
  },
};
