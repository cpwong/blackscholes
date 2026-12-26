import { priceOptions } from './blackscholes.js';
import { applyStockQuote, formatNumber, pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const form = document.getElementById('simulator-inputs');
const useCall = document.getElementById('button-call');
const fields = pricingFields({ stock: 'stock', days: 'dte', volatility: 'vol', strike: 'strike' });
const inputs = Object.values(fields);
const chart = document.querySelector('.premium-chart');
const chartTracks = chart.querySelectorAll('.chart-track');

const rangeFields = [fields.stock, fields.days, fields.volatility];
const stockSlider = document.getElementById('slider-stock');
const defaultStockRange = { min: fields.stock.min, max: fields.stock.max };

function setStockRange(min, max) {
  fields.stock.min = stockSlider.min = min;
  fields.stock.max = stockSlider.max = max;
}

function updateChart(prices) {
  chart.hidden = !prices;
  if (!prices) return;

  const { call, put } = prices;
  const left = Math.min(0, call.extrinsic, put.extrinsic);
  const right = Math.max(call.intrinsic, put.intrinsic, call.premium, put.premium);
  const span = (right - left) || 1;
  for (const track of chartTracks) track.style.setProperty('--zero', (-left / span) * 100 + '%');

  for (const type of ['call', 'put']) {
    const { intrinsic, extrinsic } = prices[type];
    const intrinsicSegment = document.getElementById('chart-' + type + '-int');
    const extrinsicSegment = document.getElementById('chart-' + type + '-ext');
    const extrinsicStart = extrinsic < 0 ? extrinsic : intrinsic;

    intrinsicSegment.style.left = ((-left) / span) * 100 + '%';
    intrinsicSegment.style.width = (intrinsic / span) * 100 + '%';
    extrinsicSegment.style.left = ((extrinsicStart - left) / span) * 100 + '%';
    extrinsicSegment.style.width = (Math.abs(extrinsic) / span) * 100 + '%';
  }
}

function updatePage() {
  const invalid = validateFields(inputs);
  const prices = invalid ? null : priceOptions(pricingInputs({
    stock: fields.stock.valueAsNumber,
    days: fields.days.valueAsNumber,
    volatility: fields.volatility.valueAsNumber,
    strike: fields.strike.valueAsNumber,
  }));

  updateChart(prices);
  for (const type of ['call', 'put']) {
    const option = prices?.[type];
    document.getElementById(type).textContent = formatNumber(option?.premium, 2);
    document.getElementById(type + '-int').textContent = formatNumber(option?.intrinsic, 2);
    document.getElementById(type + '-ext').textContent = formatNumber(option?.extrinsic, 2);
  }

  const option = useCall.checked ? prices?.call : prices?.put;
  document.getElementById('gauge-delta').textContent = formatNumber(option?.delta, 4);
  document.getElementById('gauge-theta').textContent = formatNumber(option?.theta, 4);
  document.getElementById('gauge-gamma').textContent = formatNumber(prices?.gamma, 4);
  document.getElementById('gauge-vega').textContent = formatNumber(prices?.vega, 4);
}

fields.stock.addEventListener('stockquote', (event) => {
  const { price } = event.detail;
  if (price < Number(fields.stock.min) || price > Number(fields.stock.max)) {
    setStockRange(Math.max(0.01, Math.floor(price / 2)), Math.ceil(price * 1.5));
  }
});
applyStockQuote(fields.stock);

for (const input of rangeFields) {
  const slider = document.getElementById('slider-' + input.id);
  slider.defaultValue = input.defaultValue;
  slider.value = input.value;
  slider.addEventListener('input', () => {
    input.value = slider.value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  input.addEventListener('input', () => {
    if (input.validity.valid) slider.value = input.value;
    updatePage();
  });
}
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('reset', () => {
  setStockRange(defaultStockRange.min, defaultStockRange.max);
  requestAnimationFrame(updatePage);
});
fields.strike.addEventListener('input', updatePage);
for (const button of document.querySelectorAll('[name="option-type"]')) {
  button.addEventListener('change', updatePage);
}
updatePage();
