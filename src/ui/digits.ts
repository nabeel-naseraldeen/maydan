import type { DigitStyle } from './settings';

const formatters: Record<DigitStyle, Intl.NumberFormat> = {
  arabic: new Intl.NumberFormat('ar-EG', { useGrouping: false }),
  western: new Intl.NumberFormat('en-US', { useGrouping: false }),
};

/** Format a number (score, points, seconds) in the chosen digit style. */
export function formatNumber(n: number, style: DigitStyle): string {
  return formatters[style].format(n);
}

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';

/** Convert Western digits inside free text (questions, options) to the chosen style. */
export function localizeDigits(text: string, style: DigitStyle): string {
  if (style === 'western') {
    return text.replace(/٫/g, '.').replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)));
  }
  return text
    .replace(/([0-9])\.([0-9])/g, '$1٫$2')
    .replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]);
}
