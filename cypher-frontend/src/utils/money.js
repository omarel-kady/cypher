export const DEFAULT_CURRENCY_CODE = 'EGP';
export const DEFAULT_CURRENCY_LABEL = 'EGP';

export function formatMoney(value, options = {}) {
  const {
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
    compact = false,
    hideCurrency = false,
  } = options;

  const amount = Number(value || 0);
  
  const formatOptions = {
    minimumFractionDigits,
    maximumFractionDigits,
  };

  if (compact) {
    formatOptions.notation = 'compact';
    formatOptions.compactDisplay = 'short';
  }

  const formattedAmount = amount.toLocaleString(undefined, formatOptions);
  
  if (hideCurrency) {
    return formattedAmount;
  }

  return `${formattedAmount} ${DEFAULT_CURRENCY_LABEL}`;
}
