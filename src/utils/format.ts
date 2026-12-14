const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatFaNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const fixed = value.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  const joined = decPart !== undefined ? `${formattedInt}٫${decPart}` : formattedInt;
  return toPersianDigits(joined);
}

export function formatSI(value: number, unit: string, decimals = 2): string {
  if (!Number.isFinite(value)) return `OL ${unit}`;
  const abs = Math.abs(value);
  if (abs === 0) return `0.00 ${unit}`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(decimals)} M${unit}`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(decimals)} k${unit}`;
  if (abs >= 1) return `${value.toFixed(decimals)} ${unit}`;
  if (abs >= 1e-3) return `${(value * 1e3).toFixed(decimals)} m${unit}`;
  if (abs >= 1e-6) return `${(value * 1e6).toFixed(decimals)} μ${unit}`;
  return `${(value * 1e9).toFixed(decimals)} n${unit}`;
}

export function formatSIPersian(value: number, unitFa: string, decimals = 2): string {
  if (!Number.isFinite(value)) return `بی‌نهایت ${unitFa}`;
  const abs = Math.abs(value);
  let scaled = value;
  let prefix = '';
  if (abs >= 1e6) {
    scaled = value / 1e6;
    prefix = 'مگا';
  } else if (abs >= 1e3) {
    scaled = value / 1e3;
    prefix = 'کیلو';
  } else if (abs > 0 && abs < 1e-3) {
    scaled = value * 1e6;
    prefix = 'میکرو';
  } else if (abs > 0 && abs < 1) {
    scaled = value * 1e3;
    prefix = 'میلی‌';
  }
  return `${formatFaNumber(scaled, decimals)} ${prefix}${unitFa}`;
}
