import { useState } from "react";
import { useCurrency } from "../contexts/useCurrency.js";
import ThemeModeToggle from "./ThemeModeToggle.jsx";
import {
  convertCurrency,
  exchangeRateLabel,
  formatCurrencyAmount,
} from "../utils/currency.js";
import "./CurrencyTools.css";

function CurrencyTools() {
  const { displayCurrency, setDisplayCurrency } = useCurrency();
  const [converterOpen, setConverterOpen] = useState(false);
  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("PHP");
  const numericAmount = Number(amount);
  const validAmount = amount !== "" && Number.isFinite(numericAmount) && numericAmount >= 0;
  const converted = validAmount
    ? formatCurrencyAmount(
        convertCurrency(numericAmount, fromCurrency, toCurrency),
        toCurrency
      )
    : "Enter an amount";

  function swapCurrencies() {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  return (
    <div className="global-currency-bar">
      <ThemeModeToggle />
      <div className="currency-display-controls">
        <span className="global-currency-label">Display currency</span>
        <div className="global-currency-switch" role="group" aria-label="Display currency">
          <button
            type="button"
            aria-pressed={displayCurrency === "PHP"}
            className={displayCurrency === "PHP" ? "selected" : ""}
            onClick={() => setDisplayCurrency("PHP")}
          >
            PHP ₱
          </button>
          <button
            type="button"
            aria-pressed={displayCurrency === "USD"}
            className={displayCurrency === "USD" ? "selected" : ""}
            onClick={() => setDisplayCurrency("USD")}
          >
            USD $
          </button>
        </div>
        <button
          type="button"
          className="global-converter-toggle"
          aria-expanded={converterOpen}
          aria-controls="currency-converter"
          onClick={() => setConverterOpen((open) => !open)}
        >
          {converterOpen ? "Close converter" : "Currency converter"}
        </button>
      </div>

      {converterOpen && (
        <section
          className="currency-converter"
          id="currency-converter"
          aria-label="Currency converter"
        >
          <h2>Currency converter</h2>
          <div className="currency-converter-fields">
            <label>
              Amount
              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </label>
            <label>
              From
              <select
                value={fromCurrency}
                onChange={(event) => setFromCurrency(event.target.value)}
              >
                <option value="USD">USD ($)</option>
                <option value="PHP">PHP (₱)</option>
              </select>
            </label>
            <button
              type="button"
              className="currency-swap"
              aria-label="Swap currencies"
              onClick={swapCurrencies}
            >
              ⇄
            </button>
            <label>
              To
              <select
                value={toCurrency}
                onChange={(event) => setToCurrency(event.target.value)}
              >
                <option value="PHP">PHP (₱)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>
          <p className="currency-converter-result" aria-live="polite">{converted}</p>
          <p className="currency-converter-rate">Fixed rate: {exchangeRateLabel}</p>
        </section>
      )}
    </div>
  );
}

export default CurrencyTools;
