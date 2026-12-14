import { ExperimentDefinition } from './types';

export const exp02OhmsLaw: ExperimentDefinition = {
  id: 'exp-02',
  number: 2,
  title: 'آزمایش ۲: تحقیق قانون اهم و بررسی المان غیرخطی (لامپ رشته‌ای)',
  shortTitle: 'قانون اهم و منحنی V-I',
  category: 'DC',
  goal: 'رسم منحنی ولتاژ برحسب جریان برای مقاومت خطی ۳۳۰ اهمی (تأیید قانون اهم) و مقایسه آن با رفتار غیرخطی لامپ رشته‌ای تنگستن.',
  theorySummary:
    'در مقاومت‌های اهمی در دمای ثابت، نسبت ولتاژ به جریان مقدار ثابتی برابر با مقاومت (R = V/I) است و نمودار V-I خط راست گذرنده از مبدأ می‌شود. در مقابل، در لامپ رشته‌ای با افزایش جریان، دمای رشته تنگستن بالا رفته و مقاومت افزایش می‌یابد که باعث خمیدگی منحنی می‌شود.',
  formulas: [
    { label: 'قانون اهم', latexText: 'V = I × R' },
    { label: 'مقاومت حرارتی رشته', latexText: 'R(T) = R0 [1 + α(T - T0)]' },
  ],
  instruments: { psu: true, dmm: true, fg: false, osc: false },
  defaultBench: {
    psu: { enabled: true, voltage: 5, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'MA', fuseBlown: false },
    fg: { enabled: false, waveform: 'sine', frequency: 1000, vpp: 5, offset: 0 },
    osc: { timeDiv: 0.0005, ch1VoltsDiv: 2, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: true },
    probePositionCm: 0,
  },
  initialComponents: [
    { id: 'r1', kind: 'resistor', label: 'R', value: 330, pins: ['bb:e12', 'bb:e18'] },
    {
      id: 'lamp1',
      kind: 'lamp',
      label: 'لامپ تنگستن',
      value: 22,
      pins: ['bb:e30', 'bb:e36'],
      meta: { coldResistance: 22 },
    },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'اتصال مثبت منبع تغذیه به ریل قرمز',
      instruction: 'فیش مثبت منبع تغذیه (PSU +) را به ریل قرمز بالای بردبورد وصل کنید.',
      fromPin: 'inst:psu_pos',
      toPin: 'bb:top+:2',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'اتصال منفی منبع تغذیه به ریل آبی',
      instruction: 'فیش منفی منبع تغذیه (PSU -) را به ریل آبی بالای بردبورد وصل کنید.',
      fromPin: 'inst:psu_neg',
      toPin: 'bb:top-:2',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'ورود جریان به آمپرمتر (اتصال سری)',
      instruction: 'برای بستن آمپرمتر به صورت سری، از ریل مثبت به جک mA مولتی‌متر سیم بکشید. (هرگز آمپرمتر را موازی نبندید!)',
      fromPin: 'bb:top+:6',
      toPin: 'inst:dmm_ma',
      recommendedColor: 'yellow',
      requiredDmmDial: 'MA',
    },
    {
      id: 's4',
      title: 'خروج جریان از COM به مقاومت R',
      instruction: 'از جک COM مولتی‌متر به پایه اول مقاومت 330 Ω (ستون 12) وصل کنید.',
      fromPin: 'inst:dmm_com',
      toPin: 'bb:a12',
      recommendedColor: 'blue',
    },
    {
      id: 's5',
      title: 'برگشت جریان از مقاومت به زمین',
      instruction: 'پایه دوم مقاومت 330 Ω (ستون 18) را به ریل منفی وصل کنید. سپس ولتاژ منبع را از ۱ تا ۱۰ ولت تغییر دهید و در جدول ثبت کنید.',
      fromPin: 'bb:a18',
      toPin: 'bb:top-:8',
      recommendedColor: 'black',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:psu_pos', to: 'bb:top+:2', color: 'red' },
    { id: 'ref-2', from: 'inst:psu_neg', to: 'bb:top-:2', color: 'black' },
    { id: 'ref-3', from: 'bb:top+:6', to: 'inst:dmm_ma', color: 'yellow' },
    { id: 'ref-4', from: 'inst:dmm_com', to: 'bb:a12', color: 'blue' },
    { id: 'ref-5', from: 'bb:a18', to: 'bb:top-:8', color: 'black' },
  ],
  reportConfig: {
    columns: [
      { key: 'iMa', label: 'جریان (I)', unit: 'mA' },
      { key: 'vVolt', label: 'ولتاژ (V)', unit: 'V' },
      { key: 'rCalc', label: 'مقاومت محاسبه‌شده (V/I)', unit: 'Ω' },
    ],
    xKey: 'iMa',
    yKey: 'vVolt',
    xLabel: 'جریان I (mA)',
    yLabel: 'ولتاژ V (V)',
    captureRow: (bench, solution) => {
      const iMa = solution.dmmReading.numericValue ?? solution.psuStatus.actualCurrent * 1000;
      const v = solution.psuStatus.actualVoltage || bench.psu.voltage;
      const rCalc = Math.abs(iMa) > 0.01 ? (v / (iMa / 1000)) : 0;
      return {
        iMa: Number(iMa.toFixed(2)),
        vVolt: Number(v.toFixed(2)),
        rCalc: Number(rCalc.toFixed(1)),
      };
    },
    theoreticalCurve: (rows) => {
      if (rows.length === 0) return [];
      const maxI = Math.max(...rows.map((r) => Number(r.values.iMa) || 0), 30);
      return [
        { x: 0, y: 0 },
        { x: maxI, y: (maxI / 1000) * 330 },
      ];
    },
  },
};
