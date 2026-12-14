export interface ColorBandInfo {
  nameFa: string;
  hex: string;
  digit?: number;
  multiplier?: number;
  tolerance?: string;
}

const DIGIT_BANDS: ColorBandInfo[] = [
  { nameFa: 'مشکی', hex: '#1c1917', digit: 0, multiplier: 1 },
  { nameFa: 'قهوه‌ای', hex: '#78350f', digit: 1, multiplier: 10, tolerance: '±۱٪' },
  { nameFa: 'قرمز', hex: '#dc2626', digit: 2, multiplier: 100, tolerance: '±۲٪' },
  { nameFa: 'نارنجی', hex: '#ea580c', digit: 3, multiplier: 1000 },
  { nameFa: 'زرد', hex: '#eab308', digit: 4, multiplier: 10000 },
  { nameFa: 'سبز', hex: '#16a34a', digit: 5, multiplier: 100000, tolerance: '±۰٫۵٪' },
  { nameFa: 'آبی', hex: '#2563eb', digit: 6, multiplier: 1000000, tolerance: '±۰٫۲۵٪' },
  { nameFa: 'بنفش', hex: '#7c3aed', digit: 7, multiplier: 10000000, tolerance: '±۰٫۱٪' },
  { nameFa: 'خاکستری', hex: '#6b7280', digit: 8 },
  { nameFa: 'سفید', hex: '#f8fafc', digit: 9 },
];

const GOLD_BAND: ColorBandInfo = {
  nameFa: 'طلایی',
  hex: '#d4af37',
  multiplier: 0.1,
  tolerance: '±۵٪',
};

export function get4BandColors(ohms: number): [ColorBandInfo, ColorBandInfo, ColorBandInfo, ColorBandInfo] {
  if (ohms <= 0) {
    return [DIGIT_BANDS[0], DIGIT_BANDS[0], DIGIT_BANDS[0], GOLD_BAND];
  }
  const exp = Math.floor(Math.log10(ohms));
  let multExp = exp - 1;
  let significant = Math.round(ohms / Math.pow(10, multExp));
  if (significant >= 100) {
    significant = Math.round(significant / 10);
    multExp += 1;
  }
  const d1 = Math.max(0, Math.min(9, Math.floor(significant / 10)));
  const d2 = Math.max(0, Math.min(9, significant % 10));
  const multBand =
    multExp === -1
      ? GOLD_BAND
      : DIGIT_BANDS[Math.max(0, Math.min(7, multExp))];

  return [DIGIT_BANDS[d1], DIGIT_BANDS[d2], multBand, GOLD_BAND];
}

export { DIGIT_BANDS, GOLD_BAND };
