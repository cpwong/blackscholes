import { DAYS_PER_YEAR } from './blackscholes.js';

export const DEFAULT_SCENARIO = Object.freeze({
  days: 90,
  stock: 100,
  strike: 100,
  interest: 4.45,
  volatility: 20,
});

export const STOCK_SYMBOL_PATTERN = /^[A-Z][A-Z0-9]{0,9}(?:[.-][A-Z0-9]{1,2})?$/;
const quoteSlot = 'ptt-options:stock-quote:' + new URL('./', location.href).pathname;
const quoteCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const quoteTime = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

export function readStockQuote() {
  try {
    const quote = JSON.parse(sessionStorage.getItem(quoteSlot));
    if (typeof quote?.symbol === 'string' && STOCK_SYMBOL_PATTERN.test(quote.symbol) &&
        Number.isFinite(quote.price) && quote.price >= 0.01 && quote.price < 1e21 &&
        Number.isFinite(quote.timestamp) && quote.timestamp > 0 &&
        Number.isFinite(new Date(quote.timestamp).getTime())) {
      return quote;
    }
  } catch {
    // Pricing still works if browser storage is unavailable.
  }
  return null;
}

export function saveStockQuote(quote) {
  try {
    sessionStorage.setItem(quoteSlot, JSON.stringify(quote));
  } catch {
    // The quote can still be used in the current tool.
  }
}

export function describeStockQuote({ symbol, price, timestamp }) {
  return symbol + ' last price ' + quoteCurrency.format(price) + ' as of ' + quoteTime.format(timestamp) + ' ET.';
}

export function applyStockQuote(stock, quote = readStockQuote()) {
  if (!quote) return false;

  const previousPrice = stock.value;
  stock.dispatchEvent(new CustomEvent('stockquote', { detail: { price: quote.price } }));
  stock.value = quote.price.toFixed(2);
  if (stock.validity.valid) return true;

  stock.value = previousPrice;
  return false;
}

export function pricingFields(ids) {
  return Object.fromEntries(Object.entries(ids).map(([name, id]) => {
    const input = document.getElementById(id);
    input.defaultValue = DEFAULT_SCENARIO[name];
    return [name, input];
  }));
}

// Convert days and percentages entered in the tools to the pricing model's units.
export function pricingInputs({ days, stock, strike, interest = DEFAULT_SCENARIO.interest, volatility = DEFAULT_SCENARIO.volatility }) {
  return { time: days / DAYS_PER_YEAR, stock, strike, rate: interest / 100, vol: volatility / 100 };
}

export function formatNumber(value, decimals) {
  return Number.isFinite(value) ? value.toFixed(decimals) : '—';
}

export function validateFields(fields) {
  let firstInvalid = null;
  for (const input of fields) {
    const invalid = !input.validity.valid;
    const errorId = input.id + '-error';
    let error = document.getElementById(errorId);

    if (invalid && !error) {
      error = document.createElement('div');
      error.id = errorId;
      error.className = 'small text-danger mt-1';
      const control = input.closest('[data-field-control]') ?? input;
      control.after(error);

      const describedBy = input.getAttribute('aria-describedby');
      input.setAttribute('aria-describedby', describedBy ? describedBy + ' ' + errorId : errorId);
    }

    if (error) {
      error.textContent = invalid ? input.validationMessage : '';
      error.hidden = !invalid;
    }
    input.classList.toggle('is-invalid', invalid);
    if (invalid) {
      const disclosure = input.closest('details');
      if (disclosure) disclosure.open = true;
      input.setAttribute('aria-invalid', 'true');
      firstInvalid ??= input;
    } else {
      input.removeAttribute('aria-invalid');
    }
  }
  return firstInvalid;
}
