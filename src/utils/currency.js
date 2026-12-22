/**
 * Currency Conversion Helper (Offline)
 */

export function convertVnd(amountVnd, currencyRates, targetCurrency) {
  const rate = currencyRates[targetCurrency];
  if (!rate || rate <= 0) return 0;
  return amountVnd / rate;
}

export function convertToVnd(foreignAmount, currencyRates, targetCurrency) {
  const rate = currencyRates[targetCurrency];
  if (!rate || rate <= 0) return 0;
  return foreignAmount * rate;
}

export function formatVnd(value, lang = 'vi') {
  const num = Math.round(value || 0);
  if (lang === 'vi') {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0
    }).format(num);
  }
  const locale = lang === 'zh' ? 'zh-CN' : lang === 'kr' ? 'ko-KR' : 'en-US';
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(num)} VND`;
}

export function formatRateValue(rate, lang = 'vi') {
  if (rate == null) return '';
  const locale = lang === 'vi' ? 'vi-VN' : lang === 'zh' ? 'zh-CN' : lang === 'kr' ? 'ko-KR' : 'en-US';
  const unit = lang === 'vi' ? 'đ' : 'VND';
  return `${Number(rate).toLocaleString(locale)} ${unit}`;
}

export function formatForeign(value, currency) {
  const digits = currency === 'KRW' ? 0 : 2;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value || 0);
}
