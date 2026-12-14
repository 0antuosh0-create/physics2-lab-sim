import { ExperimentDefinition } from './types';

export const exp05InternalRes: ExperimentDefinition = {
  id: 'exp-05',
  number: 5,
  title: 'آزمایش ۵: تعیین مقاومت درونی منبع تغذیه و اثر بارگذاری',
  shortTitle: 'مقاومت درونی منبع',
  category: 'DC',
  goal: 'اندازه‌گیری افت ولتاژ ترمینال منبع تغذیه واقعی با تغییر جریان بار (V_T = E - I·r_s) و محاسبه مقاومت درونی منبع از شیب نمودار.',
  theorySummary:
    'هر منبع تغذیه واقعی را می‌توان به صورت یک نیروی محرکه ایده‌آل E سری با یک مقاومت درونی r_s مدل کرد. هنگام کشیدن جریان I از منبع، ولتاژ دو سر خروجی طبق رابطه V_T = E - I·r_s افت می‌کند. همچنین برای جریان‌های بالای ۴۰۰ میلی‌آمپر حتماً باید از جک 10A آمپرمتر استفاده شود.',
  formulas: [
    { label: 'ولتاژ ترمینال منبع', latexText: 'V_T = E - I × r_s' },
    { label: 'شیب نمودار V_T برحسب I', latexText: 'Slope = -r_s' },
  ],
  instruments: { psu: true, dmm: true, fg: false, osc: true },
  defaultBench: {
    psu: { enabled: true, voltage: 10, currentLimit: 1.0, internalResistance: 18 },
    dmm: { dial: 'A10', fuseBlown: false },
    fg: { enabled: false, waveform: 'sine', frequency: 1000, vpp: 5, offset: 0 },
    osc: { timeDiv: 0.001, ch1VoltsDiv: 5, ch2VoltsDiv: 2, xyMode: false, ch1Enabled: true, ch2Enabled: false },
    probePositionCm: 0,
  },
  initialComponents: [
    {
      id: 'rl',
      kind: 'potentiometer',
      label: 'بار R_L',
      value: 100,
      pins: ['bb:e18', 'bb:e28'],
      meta: { min: 10, max: 300, step: 10 },
    },
  ],
  guidedSteps: [
    {
      id: 's1',
      title: 'اتصال مثبت منبع به ریل تغذیه',
      instruction: 'فیش PSU + را به ریل قرمز بالای بردبورد متصل کنید.',
      fromPin: 'inst:psu_pos',
      toPin: 'bb:top+:2',
      recommendedColor: 'red',
    },
    {
      id: 's2',
      title: 'اتصال منفی منبع به ریل زمین',
      instruction: 'فیش PSU - را به ریل آبی بالای بردبورد متصل کنید.',
      fromPin: 'inst:psu_neg',
      toPin: 'bb:top-:2',
      recommendedColor: 'black',
    },
    {
      id: 's3',
      title: 'عبور جریان از جک 10A آمپرمتر',
      instruction: 'چون با کاهش بار جریان از 400 mA بیشتر می‌شود، از ریل مثبت به جک 10A مولتی‌متر سیم بکشید و سلکتور را روی 10A بگذارید.',
      fromPin: 'bb:top+:8',
      toPin: 'inst:dmm_10a',
      recommendedColor: 'yellow',
      requiredDmmDial: 'A10',
    },
    {
      id: 's4',
      title: 'خروج جریان به مقاومت بار R_L',
      instruction: 'جک COM مولتی‌متر را به پایه اول بار R_L (ستون 18) متصل کنید.',
      fromPin: 'inst:dmm_com',
      toPin: 'bb:a18',
      recommendedColor: 'blue',
    },
    {
      id: 's5',
      title: 'برگشت جریان بار به زمین',
      instruction: 'پایه دوم بار R_L (ستون 28) را به ریل منفی متصل کنید.',
      fromPin: 'bb:a28',
      toPin: 'bb:top-:16',
      recommendedColor: 'black',
    },
    {
      id: 's6',
      title: 'بستن کانال ۱ اسیلوسکوپ برای قرائت هم‌زمان V_T',
      instruction: 'پراب CH1 اسیلوسکوپ را به بالای بار (ستون 18) وصل کنید تا هم‌زمان با جریان، ولتاژ ترمینال V_T را بخوانید.',
      fromPin: 'inst:osc_ch1_tip',
      toPin: 'bb:b18',
      recommendedColor: 'green',
    },
    {
      id: 's7',
      title: 'اتصال گیره زمین CH1 به پایه زمین بار',
      instruction: 'گیره CH1 GND را به ستون 28 متصل کنید. سپس بار R_L را از 300 Ω تا 10 Ω کم کنید و هر بار داده‌ها را ثبت نمایید.',
      fromPin: 'inst:osc_ch1_gnd',
      toPin: 'bb:b28',
      recommendedColor: 'black',
    },
  ],
  referenceWires: [
    { id: 'ref-1', from: 'inst:psu_pos', to: 'bb:top+:2', color: 'red' },
    { id: 'ref-2', from: 'inst:psu_neg', to: 'bb:top-:2', color: 'black' },
    { id: 'ref-3', from: 'bb:top+:8', to: 'inst:dmm_10a', color: 'yellow' },
    { id: 'ref-4', from: 'inst:dmm_com', to: 'bb:a18', color: 'blue' },
    { id: 'ref-5', from: 'bb:a28', to: 'bb:top-:16', color: 'black' },
    { id: 'ref-6', from: 'inst:osc_ch1_tip', to: 'bb:b18', color: 'green' },
    { id: 'ref-7', from: 'inst:osc_ch1_gnd', to: 'bb:b28', color: 'black' },
  ],
  reportConfig: {
    columns: [
      { key: 'rl', label: 'مقاومت بار (R_L)', unit: 'Ω' },
      { key: 'iAmp', label: 'جریان بار (I)', unit: 'A' },
      { key: 'vTerm', label: 'ولتاژ ترمینال (V_T)', unit: 'V' },
    ],
    xKey: 'iAmp',
    yKey: 'vTerm',
    xLabel: 'جریان بار I (A)',
    yLabel: 'ولتاژ ترمینال V_T (V)',
    captureRow: (_bench, solution, components) => {
      const rl = components.find((c) => c.id === 'rl')?.value ?? 100;
      const iAmp = solution.dmmReading.numericValue ?? solution.psuStatus.actualCurrent;
      const vTerm = solution.oscWaveforms.ch1Connected
        ? solution.oscWaveforms.ch1[0] ?? solution.psuStatus.actualVoltage
        : solution.psuStatus.actualVoltage;
      return {
        rl,
        iAmp: Number(iAmp.toFixed(3)),
        vTerm: Number(vTerm.toFixed(3)),
      };
    },
    theoreticalCurve: (rows, bench) => {
      const maxI = Math.max(...rows.map((r) => Number(r.values.iAmp) || 0), 0.4);
      return [
        { x: 0, y: bench.psu.voltage },
        { x: maxI, y: bench.psu.voltage - maxI * bench.psu.internalResistance },
      ];
    },
  },
};
