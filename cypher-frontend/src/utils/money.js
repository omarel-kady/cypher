export const DEFAULT_CURRENCY_CODE = 'EGP';
export const DEFAULT_CURRENCY_LABEL = 'EGP';

export function formatMoney(value, options = {}) {
  const {
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
  } = options;

  const amount = Number(value || 0);
  return `${amount.toLocaleString(undefined, {
    minimumFractionDigits,
    maximumFractionDigits,
  })} ${DEFAULT_CURRENCY_LABEL}`;
}
