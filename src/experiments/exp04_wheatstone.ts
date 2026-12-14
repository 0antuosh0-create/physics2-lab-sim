import { ExperimentDefinition } from './types';

export const exp04Wheatstone: ExperimentDefinition = {
  id: 'exp-04',
  number: 4,
  title: 'آزمایش ۴: پل وتستون و اندازه‌گیری دقیق مقاومت مجهول',
  shortTitle: 'پل وتستون',
  category: 'DC',
  goal: 'تنظیم جعبه مقاومت R3 تا رسیدن پل وتستون به تعادل کامل (صفر شدن اختلاف پتانسیل میانی V_CD = 0) و تعیین دقیق مقدار مقاومت مجهول Rx.',
  theorySummary:
    'مدار پل وتستون شامل چهار شاخه مقاومتی است. هنگامی که نسبت مقاومت‌های دو بازو برابر باشد (R1/R2 = Rx/R3)، پتانسیل دو گره میانی C و D برابر شده و ولتاژ یا جریان پل میانی صفر می‌شود. در این حالت مقدار Rx بدون تأثیر مقاومت درونی منبع محاسبه می‌گردد.',
  formulas: [
    { label: 'شرط تعادل پل', latexText: 'R1 / R2 = Rx / R3' },
    { label: 'محاسبه مقاومت مجهول', latexText: 'Rx = R3 × (R1 / R2)' },
  ],
  instruments: { psu: true, dmm: true, fg: false, osc: false },
  defaultBench: {
    psu: { enabled: true, voltage: 6, currentLimit: 1.0, internalResistance: 0.05 },
    dmm: { dial: 'V_DC', fuseBlown: false },
    fg: { enabled: false, waveform: 'sine', frequency: 1000, vpp: 5, offset: 0 },
    osc: { timeDiv: 0.0005, ch1VoltsDiv: 2, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: true },
    probePositionCm: 0,
  },
  initialComponents: [
    { id: 'r1', kind: 'resistor', label: 'R1', value: 1000, pins: ['bb:e12', 'bb:e22'] },
    { id: 'r2', kind: 'resistor', label: 'R2', value: 1000, pins: ['bb:d12', 'bb:d34'] },
    {
      id: 'rx',
      kind: 'resistor',
      label: 'Rx',
      value: 680,
      pins: ['bb:b22', 'bb:b44'],
      meta: { isUnknown: true },
    },
    {
      id: 'r3',
      kind: 'potentiometer',
      label: 'R3',
      value: 1000,
      pins: ['bb:c34', 'bb:c44'],
      meta: { min: 100, max: 2000, step: 20 },
    },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'اتصال مثبت منبع تغذیه به رأس پل',
      instruction: 'فیش PSU + را به گره بالای پل (ستون 12، نقطه مشترک R1 و R2) وصل کنید.',
      fromPin: 'inst:psu_pos',
      toPin: 'bb:a12',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'اتصال منفی منبع به گره پایین پل',
      instruction: 'فیش PSU - را به گره پایین پل (ستون 44، نقطه مشترک Rx و R3) وصل کنید.',
      fromPin: 'inst:psu_neg',
      toPin: 'bb:a44',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'اتصال پراب مثبت گالوانومتر به گره C',
      instruction: 'جک V/Ω مولتی‌متر (حالت V DC) را به گره میانی چپ C (ستون 22، بین R1 و Rx) وصل کنید.',
      fromPin: 'inst:dmm_v_ohm',
      toPin: 'bb:a22',
      recommendedColor: 'yellow',
      requiredDmmDial: 'V_DC',
    },
    {
      id: 's4',
      title: 'اتصال پراب منفی گالوانومتر به گره D',
      instruction: 'جک COM مولتی‌متر را به گره میانی راست D (ستون 34، بین R2 و R3) وصل کنید. سپس مقدار جعبه مقاومت R3 را تغییر دهید تا ولتاژ پل صفر شود.',
      fromPin: 'inst:dmm_com',
      toPin: 'bb:a34',
      recommendedColor: 'blue',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:psu_pos', to: 'bb:a12', color: 'red' },
    { id: 'ref-2', from: 'inst:psu_neg', to: 'bb:a44', color: 'black' },
    { id: 'ref-3', from: 'inst:dmm_v_ohm', to: 'bb:a22', color: 'yellow' },
    { id: 'ref-4', from: 'inst:dmm_com', to: 'bb:a34', color: 'blue' },
  ],
  reportConfig: {
    columns: [
      { key: 'r3', label: 'مقاومت متغیر (R3)', unit: 'Ω' },
      { key: 'vBridge', label: 'ولتاژ عدم تعادل (V_CD)', unit: 'V' },
      { key: 'absV', label: 'قدرمطلق |V_CD|', unit: 'V' },
    ],
    xKey: 'r3',
    yKey: 'absV',
    xLabel: 'مقاومت جعبه R3 (Ω)',
    yLabel: '|V_CD| (V)',
    captureRow: (_bench, solution, components) => {
      const r3 = components.find((c) => c.id === 'r3')?.value ?? 0;
      const vBridge = solution.dmmReading.numericValue ?? 0;
      return {
        r3,
        vBridge: Number(vBridge.toFixed(3)),
        absV: Number(Math.abs(vBridge).toFixed(3)),
      };
    },
  },
};
