import { getStripKey, NetlistGraph } from './breadboard';
import { BenchState, LabFault, PlacedComponent, Wire } from './types';

interface DiagnosticContext {
  wires: Wire[];
  components: PlacedComponent[];
  bench: BenchState;
  net: NetlistGraph;
  dcVoltages: Map<number, number>;
  psuCurrent: number;
  inCurrentLimit: boolean;
  dmmNumeric: number | null;
  dmmOverload: boolean;
  jackValid: boolean;
  ch1Floating: boolean;
  ch2Floating: boolean;
}

function isWired(wires: Wire[], pin: string): boolean {
  return wires.some((w) => w.from === pin || w.to === pin);
}

export function detectLabFaults(ctx: DiagnosticContext): LabFault[] {
  const faults: LabFault[] = [];
  const { wires, components, bench, net, dcVoltages } = ctx;

  // 1. Same-strip redundant/shorting wire on breadboard
  if (net.sameStripShorts.length > 0) {
    faults.push({
      id: 'same-strip-short',
      severity: 'warning',
      title: 'سیم رابط در یک گره مشترک بردبورد',
      description:
        'دو سر یک سیم به پنج سوراخ عمودی هم‌متصل (یا یک ریل افقی مشترک) وصل شده است؛ بنابراین سیم عملاً روی خودش اتصال کوتاه شده است.',
      remediation:
        'هر ۵ سوراخ عمودی یک ستون (`a–e` یا `f–j`) از داخل به هم متصل‌اند. سر دیگر سیم را به ستون یا ریل متفاوتی منتقل کنید.',
    });
  }

  // 2. Direct PSU short circuit / CC mode
  const psuPosWired = isWired(wires, 'inst:psu_pos');
  const psuNegWired = isWired(wires, 'inst:psu_neg');
  if (bench.psu.enabled && psuPosWired && psuNegWired) {
    const nPos = net.stripToNode.get('inst:psu_pos');
    const nNeg = net.stripToNode.get('inst:psu_neg');
    if (nPos !== undefined && nPos === nNeg) {
      faults.push({
        id: 'psu-direct-short',
        severity: 'critical',
        title: 'اتصال کوتاه مستقیم در منبع تغذیه (Short Circuit)',
        description:
          'قطب مثبت و منفی منبع تغذیه بدون عبور از بار مقاومتی مستقیماً به هم وصل شده‌اند! منبع وارد حالت محدودیت جریان (CC) شده است.',
        remediation:
          'سیم‌های متصل به `PSU +` و `PSU -` را بررسی کنید؛ مطمئن شوید روی یک ستون مشترک بردبورد قرار نگرفته‌اند.',
      });
    } else if (ctx.inCurrentLimit) {
      faults.push({
        id: 'psu-current-limit',
        severity: 'critical',
        title: 'جریان بیش از حد مجاز منبع تغذیه (محدودیت CC)',
        description:
          'جریان خروجی مدار از حد مجاز منبع تغذیه فراتر رفته است. ممکن است آمپرمتر به صورت موازی بسته شده یا مقاومتی اتصال کوتاه شده باشد.',
        remediation:
          'سیم‌بندی مسیر جریان و اتصالات موازی آمپرمتر یا منبع را بازبینی کنید.',
      });
    }
  }

  // 3. DMM Jack vs Dial mismatch
  if (!ctx.jackValid) {
    faults.push({
      id: 'dmm-jack-mismatch',
      severity: 'critical',
      title: 'عدم تطابق جک و سلکتور مولتی‌متر',
      description:
        'وضعیت سلکتور چرخان مولتی‌متر با جکی که سیم قرمز به آن وصل شده همخوانی ندارد (مثلاً سلکتور روی ولتاژ است اما سیم به جک mA وصل شده).',
      remediation:
        'برای اندازه‌گیری ولتاژ و مقاومت سیم قرمز را به جک `V/Ω` و برای جریان به جک `mA` یا `10A` وصل کنید.',
    });
  }

  // 4. Parallel Ammeter / Fuse Blown
  if (bench.dmm.fuseBlown) {
    faults.push({
      id: 'dmm-fuse-blown',
      severity: 'critical',
      title: 'سوختن فیوز محافظ آمپرمتر مولتی‌متر',
      description:
        'آمپرمتر (رنج mA) به صورت موازی در مدار بسته شده یا جریانی بیش از ۴۰۰ میلی‌آمپر از آن عبور کرده است! در آزمایشگاه واقعی فیوز مولتی‌متر می‌سوزد.',
      remediation:
        'ابتدا آمپرمتر را به صورت **سری** در شاخه مدار ببندید (یا برای جریان‌های بالا از جک `10A` استفاده کنید)، سپس دکمه «تعویض فیوز» را روی مولتی‌متر بزنید.',
    });
  } else if (
    (bench.dmm.dial === 'MA' || bench.dmm.dial === 'A10') &&
    ctx.dmmOverload
  ) {
    faults.push({
      id: 'dmm-ammeter-overload',
      severity: 'critical',
      title: 'اضافه‌جریان خطرناک در آمپرمتر (اتصال موازی احتمالی)',
      description:
        'جریان عبوری از آمپرمتر از ظرفیت جک `mA` (۴۰۰ میلی‌آمپر) فراتر رفته است! اتصال موازی آمپرمتر به دو سر منبع یا مقاومت باعث اتصال کوتاه می‌شود.',
      remediation:
        'آمپرمتر باید **سری** در مسیر جریان بسته شود، نه موازی با دو سر قطعه یا منبع.',
    });
  }

  // 5. Ohmmeter used on powered circuit
  if (
    bench.dmm.dial === 'OHM' &&
    isWired(wires, 'inst:dmm_v_ohm') &&
    isWired(wires, 'inst:dmm_com') &&
    ((bench.psu.enabled && psuPosWired) ||
      (bench.fg.enabled && isWired(wires, 'inst:fg_out')))
  ) {
    faults.push({
      id: 'ohmmeter-on-live-circuit',
      severity: 'critical',
      title: 'اندازه‌گیری مقاومت در مدار برق‌دار',
      description:
        'سلکتور مولتی‌متر روی اهم‌متر (Ω) است در حالی که منبع تغذیه یا ژنراتور تابع روشن و متصل است! این کار هم عدد غلط می‌دهد و هم به اهم‌متر آسیب می‌زند.',
      remediation:
        'پیش از اندازه‌گیری مقاومت، کلید خروجی منبع تغذیه را خاموش کنید یا قطعه را از مدار تغذیه جدا نمایید.',
    });
  }

  // 6. Oscilloscope Shared Earth Ground Conflict
  if (net.oscGroundConflict) {
    // Check if they are in an isolated transformer/Faraday secondary circuit (no DC path between ch1_gnd and ch2_gnd without osc merge)
    faults.push({
      id: 'osc-shared-ground-short',
      severity: 'critical',
      title: 'خطای ارت مشترک اسیلوسکوپ (اتصال کوتاه با گیره زمین)',
      description:
        'گیره زمین کانال ۱ و کانال ۲ در اسیلوسکوپ از داخل به هم متصل هستند. اتصال این دو گیره به دو نقطه با پتانسیل متفاوت، بین آن دو گره اتصال کوتاه ایجاد کرده است!',
      remediation:
        'در مدارهای غیر ایزوله، هر دو گیره زمین (`CH1 GND` و `CH2 GND`) را فقط به یک مرجع زمین مشترک (`GND`) ببندید. برای مثال در مدار RLC سری، مقاومت را در سمت زمین قرار دهید.',
    });
  }

  // 7. Floating Oscilloscope Ground
  if (ctx.ch1Floating || ctx.ch2Floating) {
    faults.push({
      id: 'osc-floating-ground',
      severity: 'warning',
      title: 'گیره زمین پراب اسیلوسکوپ متصل نیست (Floating Ground)',
      description:
        'نوک پراب اسیلوسکوپ متصل است اما گیره زمین (GND) آن به مدار وصل نشده است؛ به همین دلیل موج دچار نویز ۵۰ هرتز برق شهر شده و مرجع ولتاژ نامعتبر است.',
      remediation:
        'گیره زمین اسیلوسکوپ را به گره مرجع منفی مدار (`GND`) متصل کنید.',
    });
  }

  // 8. Reversed Polarity on Electrolytic Capacitor (Exp 7)
  for (const comp of components) {
    if (comp.kind === 'electrolytic_capacitor' && comp.pins.length >= 2) {
      const nPos = net.stripToNode.get(getStripKey(comp.pins[0]));
      const nNeg = net.stripToNode.get(getStripKey(comp.pins[1]));
      if (nPos !== undefined && nNeg !== undefined) {
        const vCap = (dcVoltages.get(nPos) ?? 0) - (dcVoltages.get(nNeg) ?? 0);
        if (vCap < -0.5) {
          faults.push({
            id: `rev-cap-${comp.id}`,
            severity: 'critical',
            title: 'قطبیت معکوس خازن الکترولیتی!',
            description: `ولتاژ دو سر خازن ${comp.label} برعکس اعمال شده است (${vCap.toFixed(1)} V). پایه مثبت خازن الکترولیتی پتانسیل کمتری نسبت به پایه منفی دارد.`,
            remediation:
              'سیم‌بندی تغذیه یا جهت قرارگیری پایه مثبت (+) و منفی (-) خازن را اصلاح کنید؛ ولتاژ معکوس در آزمایشگاه واقعی باعث داغ شدن و ترکیدن خازن می‌شود.',
          });
        }
      }
    }
  }

  return faults;
}
