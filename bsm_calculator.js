import { priceOptions } from './blackscholes.js';
import { applyStockQuote, formatNumber, pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const fields = pricingFields({
  days: 'dte',
  strike: 'strike',
  stock: 'stock',
  interest: 'interest',
  volatility: 'volatility',
});
const inputs = Object.values(fields);

function updatePage() {
  const invalid = validateFields(inputs);
  const entered = Object.fromEntries(Object.entries(fields).map(([name, input]) => [name, input.valueAsNumber]));
  const prices = invalid ? null : priceOptions(pricingInputs(entered));

  for (const type of ['call', 'put']) {
    for (const amount of ['premium', 'intrinsic', 'extrinsic']) {
      const value = prices?.[type][amount];
      document.getElementById(type + '-' + amount).textContent =
        Number.isFinite(value) ? '$ ' + value.toFixed(2) : '—';
    }
    for (const greek of ['delta', 'theta']) {
      document.getElementById(type + '-' + greek).textContent = formatNumber(prices?.[type][greek], 4);
    }
  }
  document.getElementById('gamma').textContent = formatNumber(prices?.gamma, 4);
  document.getElementById('vega').textContent = formatNumber(prices?.vega, 4);
}

for (const input of inputs) input.addEventListener('input', updatePage);
applyStockQuote(fields.stock);
updatePage();
