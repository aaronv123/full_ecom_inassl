import { useCallback, useMemo, useState } from "react";
import { convertCurrency, formatCurrencyAmount } from "../utils/currency.js";

import { CurrencyContext } from "./currencyContext.js";

const storageKey = "shopbyte-display-currency";

export function CurrencyProvider({ children }) {
  const [displayCurrency, setDisplayCurrencyState] = useState(() => {
    return window.localStorage.getItem(storageKey) === "USD" ? "USD" : "PHP";
  });

  const setDisplayCurrency = useCallback((currency) => {
    if (currency !== "USD" && currency !== "PHP") return;
    window.localStorage.setItem(storageKey, currency);
    setDisplayCurrencyState(currency);
  }, []);

  const formatMoney = useCallback(
    (usdAmount) =>
      formatCurrencyAmount(
        convertCurrency(usdAmount, "USD", displayCurrency),
        displayCurrency
      ),
    [displayCurrency]
  );
  const formatAmount = useCallback(
    (amount, sourceCurrency) =>
      formatCurrencyAmount(
        convertCurrency(amount, sourceCurrency, displayCurrency),
        displayCurrency
      ),
    [displayCurrency]
  );

  const value = useMemo(
    () => ({ displayCurrency, setDisplayCurrency, formatMoney, formatAmount }),
    [displayCurrency, setDisplayCurrency, formatMoney, formatAmount]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}
