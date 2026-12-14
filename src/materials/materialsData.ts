import { ComponentKind } from '../engine/types';

export interface MaterialSpec {
  id: string;
  nameFa: string;
  alloyFormula: string;
  categoryFa: string;
  resistivityOhmM?: string;
  tempCoeffPerK?: string;
  permeabilityOrDielectric?: string;
  microstructureNote: string;
  electricalBehavior: string;
  metallurgicalApp: string;
}

export const MATERIALS_CATALOG: Record<string, MaterialSpec> = {
  carbon_film: {
    id: 'carbon_film',
    nameFa: 'فیلم کربنی / سرامیکی',
    alloyFormula: 'C + Al₂O₃ Substrate',
    categoryFa: 'مقاومت لایه‌ای متداول',
    resistivityOhmM: '≈ 3.5 × 10⁻⁵ Ω·m',
    tempCoeffPerK: '-0.0005 K⁻¹',
    microstructureNote:
      'لایه نازک کربن پیرولیتیک رسوب‌داده‌شده روی مغزی سرامیکی آلومینا با شیار مارپیچ لیزری برای تنظیم دقیق مقاومت.',
    electricalBehavior:
      'رفتار خطی (اهمی) در بازه ولتاژ استاندارد با ضریب دمایی اندک منفی ناشی از ویژگی شبه‌فلزی کربن.',
    metallurgicalApp:
      'مقاومت‌های عمومی مدارات آزمایشگاهی، تقسیم ولتاژ و محدودکننده جریان تا توان ۰٫۲۵ وات.',
  },
  manganin: {
    id: 'manganin',
    nameFa: 'آلیاژ منگنین (Manganin)',
    alloyFormula: 'Cu₈₆Mn₁₂Ni₂',
    categoryFa: 'آلیاژ دقیق اندازه‌گیری',
    resistivityOhmM: '4.82 × 10⁻⁷ Ω·m',
    tempCoeffPerK: '±2 × 10⁻⁶ K⁻¹',
    microstructureNote:
      'محلول جامد مس-منگنز-نیکل؛ اتم‌های حل‌شونده منگنز و نیکل بی‌نظمی شبکه کریستالی و مقاومت باقیمانده (ρ_R) را به شدت بالا می‌برند.',
    electricalBehavior:
      'طبق قانون ماتیسن (ρ = ρ_R + ρ_L(T)) چون ρ_R بر پراکندگی حرارتی فونون‌ها غلبه دارد، مقاومت با تغییر دما تقریباً ثابت می‌ماند.',
    metallurgicalApp:
      'ساخت مقاومت‌های مرجع پل وتستون، جعبه‌های مقاومت دهدهی و شانت‌های جریان دقیق (۱۰ آمپر).',
  },
  copper: {
    id: 'copper',
    nameFa: 'مس خالص آنیل‌شده (ETP Cu)',
    alloyFormula: 'Cu (99.95%)',
    categoryFa: 'رسانای خالص FCC',
    resistivityOhmM: '1.68 × 10⁻⁸ Ω·m',
    tempCoeffPerK: '+0.0039 K⁻¹',
    microstructureNote:
      'ساختار بلوری FCC با چگالی بالای الکترون‌های آزاد؛ نبود اتم‌های ناخالصی باعث کمینه شدن پراکندگی باقیمانده (ρ_R) می‌شود.',
    electricalBehavior:
      'رسانایی فوق‌العاده بالا ولی حساس به دما (افزایش ۳٫۹٪ مقاومت به ازای هر ۱۰ درجه سانتی‌گراد رشد دما).',
    metallurgicalApp:
      'سیم‌های رابط بردبورد، شینه‌های تغذیه، سیم‌پیچ سلف‌ها و ترانسفورماتورها (انتخاب ضعیف برای مقاومت مرجع دقیق).',
  },
  tungsten: {
    id: 'tungsten',
    nameFa: 'تنگستن کشیده‌شده (Tungsten)',
    alloyFormula: 'W (BCC Refractory)',
    categoryFa: 'فلز دیرگداز غیرخطی',
    resistivityOhmM: '5.6 × 10⁻⁸ → 7.5 × 10⁻⁷ Ω·m',
    tempCoeffPerK: '+0.0045 K⁻¹',
    microstructureNote:
      'فلز با ساختار BCC و دمای ذوب ۳۴۲۲ درجه سانتی‌گراد؛ دانه‌های کشیده مقاوم در برابر خزش حرارتی با افزودن مقادیر جزئی پتاسیم.',
    electricalBehavior:
      'با عبور جریان و گرمایش ژولی، دامنه ارتعاشات شبکه (فونون‌ها) به شدت بالا رفته و مقاومت بیش از ۸ برابر مقدار سرد می‌شود (منحنی V-I غیرخطی).',
    metallurgicalApp:
      'رشته لامپ‌های رشته‌ای، کاتد میکروسکوپ الکترونی و المنت‌های کوره‌های خلأ دمای بالا.',
  },
  nichrome: {
    id: 'nichrome',
    nameFa: 'آلیاژ نیکروم (Nichrome 80)',
    alloyFormula: 'Ni₈₀Cr₂₀',
    categoryFa: 'آلیاژ مقاومتی حرارتی',
    resistivityOhmM: '1.10 × 10⁻⁶ Ω·m',
    tempCoeffPerK: '+0.0004 K⁻¹',
    microstructureNote:
      'تشکیل لایه اکسید محافظ Cr₂O₃ روی سطح در دمای بالا که از اکسیداسیون پیوسته سیم جلوگیری می‌کند.',
    electricalBehavior:
      'مقاومت ویژه ۶۵ برابر مس و پایداری ابعادی و الکتریکی عالی در دماهای بالا.',
    metallurgicalApp:
      'المنت‌های گرمایشی آزمایشگاهی، رئوستاهای قدرت و سیم‌های مقاومت سیم‌پیچی‌شده.',
  },
  polypropylene_film: {
    id: 'polypropylene_film',
    nameFa: 'فیلم پلی‌پروپیلن / سرامیک غیرقطبی',
    alloyFormula: '(C₃H₆)ₙ / TiO₂ Ceramic',
    categoryFa: 'دی‌الکتریک غیرقطبی فرکانس بالا',
    permeabilityOrDielectric: 'ε_r ≈ 2.2 – 30 | tan δ < 0.001',
    microstructureNote:
      'زنجیره‌های پلیمری متقارن بدون دوقطبی دائم (یا ساختار بلوری پروسکایت پایدار) با الکترودهای متالایز آلومینیومی.',
    electricalBehavior:
      'بدون نیاز به پلاریته (غیرقطبی)، مناسب برای جریان متناوب AC و تشدید RLC با تلفات دی‌الکتریک ناچیز.',
    metallurgicalApp:
      'خازن‌های مدارهای تشدید فرکانس رادیویی، فیلترهای AC و مدارهای فازساز اسیلوسکوپ.',
  },
  anodized_al_oxide: {
    id: 'anodized_al_oxide',
    nameFa: 'خازن الکترولیتی اکسید آلومینیوم',
    alloyFormula: 'Al / Al₂O₃ / Liquid Electrolyte',
    categoryFa: 'دی‌الکتریک اکسیدی آندایزشده (قطبی)',
    permeabilityOrDielectric: 'ε_r ≈ 8.5 – 10',
    microstructureNote:
      'فویل آلومینیوم اچ‌شده (برای افزایش سطح مؤثر) که به روش الکتروشیمیایی لایه سدکننده‌ی فوق‌نازک Al₂O₃ روی آند رشد داده شده است.',
    electricalBehavior:
      'ظرفیت بسیار بالا در حجم کم؛ اما دی‌الکتریک اکسیدی فقط در یک جهت پلاریته پایدار است و ولتاژ معکوس باعث شکست الکتروشیمیایی و تولید گاز هیدروژن می‌شود.',
    metallurgicalApp:
      'فیلترهای تغذیه DC، مدارهای ثابت زمانی طولانی (RC) و ذخیره انرژی؛ نیازمند رعایت دقیق قطب (+) و (−).',
  },
  air_core: {
    id: 'air_core',
    nameFa: 'هسته هوا (Air Core)',
    alloyFormula: 'Cu Winding / Non-magnetic',
    categoryFa: 'سیم‌پیچ بدون هسته فرومغناطیس',
    permeabilityOrDielectric: 'μ_r = 1.0',
    microstructureNote:
      'سیم‌پیچ مسی لاک‌دار (Cu آنیل‌شده) پیچیده‌شده روی بوبین عایق پلیمری بدون ماده فرومغناطیس.',
    electricalBehavior:
      'پاسخ کاملاً خطی بدون اشباع مغناطیسی و بدون تلفات جریان گردابی؛ اندوکتانس و شار القایی متوسط.',
    metallurgicalApp:
      'سیم‌لوله‌های مرجع اندازه‌گیری میدان مغناطیسی (قانون آمپر) و سیم‌پیچ‌های استاندارد کالیبراسیون.',
  },
  silicon_steel: {
    id: 'silicon_steel',
    nameFa: 'فولاد سیلیکونی ورقه‌ورقه',
    alloyFormula: 'Fe – 3.2% Si (Laminated)',
    categoryFa: 'فرومغناطیس نرم فلزی',
    resistivityOhmM: '4.7 × 10⁻⁷ Ω·m',
    permeabilityOrDielectric: 'μ_r(eff) ≈ 4.2',
    microstructureNote:
      'افزودن ~۳٪ سیلیسیم به آهن BCC مقاومت ویژه را ۴ برابر کرده و ناهمسانگردی مگنتواستریکشن را کاهش می‌دهد؛ ورقه‌ورقه شدن با عایق بین لایه‌ها مسیر جریان گردابی را می‌بندد.',
    electricalBehavior:
      'تمرکز شدید شار مغناطیسی و افزایش چندبرابری ولتاژ القایی فارادی؛ در فرکانس‌های چند کیلوهرتز بخشی از انرژی به صورت تلفات گردابی و هیسترزیس تلف می‌شود.',
    metallurgicalApp:
      'هسته ترانسفورماتورهای قدرت، استاتور موتورهای الکتریکی و رآکتورهای صنعتی.',
  },
  mnzn_ferrite: {
    id: 'mnzn_ferrite',
    nameFa: 'فریت نرم منگنز-روی (Mn-Zn)',
    alloyFormula: '(Mn, Zn)Fe₂O₄ Spinel Ceramic',
    categoryFa: 'سرامیک فرومغناطیس نرم فرکانس بالا',
    resistivityOhmM: '≈ 1.0 Ω·m',
    permeabilityOrDielectric: 'μ_r(eff) ≈ 6.5',
    microstructureNote:
      'سرامیک اکسیدی با ساختار بلوری اسپینل زینترشده؛ به دلیل ماهیت یونی/کووالانسی، تقریباً عایق الکتریکی محسوب می‌شود.',
    electricalBehavior:
      'نفوذپذیری بالا هم‌زمان با سرکوب کامل جریان‌های گردابی در فرکانس‌های کیلوهرتز و مگاهرتز؛ قله تشدید RLC تیزتر (Q بالاتر) و القای فارادی قوی‌تر.',
    metallurgicalApp:
      'سلف‌های منابع تغذیه سوئیچینگ، آنتن‌های فریت و ترانسفورماتورهای فرکانس بالا.',
  },
};

export function getMaterialForComponent(
  kind: ComponentKind,
  compId: string,
  expId: string,
  coreMaterial: 'air' | 'silicon_steel' | 'ferrite' = 'air',
  bridgeAlloy: 'manganin' | 'copper' = 'manganin'
): MaterialSpec {
  if (kind === 'lamp') return MATERIALS_CATALOG.tungsten;
  if (kind === 'electrolytic_capacitor') return MATERIALS_CATALOG.anodized_al_oxide;
  if (kind === 'capacitor') return MATERIALS_CATALOG.polypropylene_film;
  if (kind === 'potentiometer') {
    return expId === 'exp-04' && bridgeAlloy === 'copper'
      ? MATERIALS_CATALOG.copper
      : MATERIALS_CATALOG.manganin;
  }
  if (kind === 'inductor' || kind === 'coil_primary' || kind === 'coil_secondary') {
    if (coreMaterial === 'silicon_steel') return MATERIALS_CATALOG.silicon_steel;
    if (coreMaterial === 'ferrite') return MATERIALS_CATALOG.mnzn_ferrite;
    return MATERIALS_CATALOG.air_core;
  }
  if (expId === 'exp-04' && (compId === 'r1' || compId === 'r2')) {
    return MATERIALS_CATALOG.manganin;
  }
  return MATERIALS_CATALOG.carbon_film;
}
