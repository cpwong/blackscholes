import { DAYS_PER_YEAR } from './blackscholes.js';

export const DEFAULT_SCENARIO = Object.freeze({
  days: 90,
  stock: 100,
  strike: 100,
  interest: 0.25,
  volatility: 20,
});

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
