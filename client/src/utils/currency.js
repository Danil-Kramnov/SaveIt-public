const CURRENCY_CONFIG = {
  EUR: { symbol: '€', locale: 'en-IE', decimals: 2 },
  UAH: { symbol: '₴', locale: 'uk-UA', decimals: 2 },
  USD: { symbol: '$', locale: 'en-US', decimals: 2 },
  GBP: { symbol: '£', locale: 'en-GB', decimals: 2 },
};

/**
 * Format a number as currency based on the currency code
 * @param {number} amount - The amount to format
 * @param {string} currencyCode - Currency code (EUR, UAH, USD, GBP)
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, currencyCode = 'EUR') => {
  const config = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.EUR;
  
  const formatted = new Intl.NumberFormat(config.locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  }).format(amount);
  
  return formatted;
};

/**
 * Get currency symbol for a currency code
 * @param {string} currencyCode - Currency code
 * @returns {string} Currency symbol
 */
export const getCurrencySymbol = (currencyCode = 'EUR') => {
  return CURRENCY_CONFIG[currencyCode]?.symbol || '€';
};

/**
 * Get locale for a currency code
 * @param {string} currencyCode - Currency code
 * @returns {string} Locale string
 */
export const getCurrencyLocale = (currencyCode = 'EUR') => {
  return CURRENCY_CONFIG[currencyCode]?.locale || 'en-IE';
};