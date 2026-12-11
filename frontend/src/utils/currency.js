export const USD_TO_PHP_RATE = 64.07;

const currencyFormatters = {
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
  PHP: new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
};

export function convertCurrency(amount, fromCurrency, toCurrency) {
  if (!currencyFormatters[fromCurrency] || !currencyFormatters[toCurrency]) {
    throw new RangeError("Currency must be USD or PHP.");
  }
  if (fromCurrency === toCurrency) return amount;
  return fromCurrency === "USD"
    ? amount * USD_TO_PHP_RATE
    : amount / USD_TO_PHP_RATE;
}

export function formatCurrencyAmount(amount, currencyCode) {
  const formatter = currencyFormatters[currencyCode];
  if (!formatter) throw new RangeError("Currency must be USD or PHP.");
  return formatter.format(amount);
}

export function toUsdStorage(amount, sourceCurrency) {
  return Number(convertCurrency(amount, sourceCurrency, "USD").toFixed(2));
}

export const exchangeRateLabel = `1 USD = ₱${USD_TO_PHP_RATE.toFixed(2)} PHP`;
