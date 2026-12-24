import { priceOptions } from './blackscholes.js';
import { DEFAULT_SCENARIO, formatNumber, pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const form = document.getElementById('simulator-inputs');
const strike = document.getElementById('strike');
const useCall = document.getElementById('button-call');
const fields = pricingFields({ stock: 'stock', days: 'dte', volatility: 'vol' });
const inputs = Object.values(fields);
const chart = document.querySelector('.premium-chart');
const chartTracks = chart.querySelectorAll('.chart-track');

strike.value = DEFAULT_SCENARIO.strike;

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
    strike: Number(strike.value),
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

for (const input of inputs) {
  const slider = document.getElementById('slider-' + input.id);
  slider.defaultValue = input.defaultValue;
  slider.value = input.value;
  slider.addEventListener('input', () => {
    input.value = slider.value;
    updatePage();
  });
  input.addEventListener('input', () => {
    if (input.validity.valid) slider.value = input.value;
    updatePage();
  });
}
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('reset', () => requestAnimationFrame(updatePage));
strike.addEventListener('change', updatePage);
for (const button of document.querySelectorAll('[name="option-type"]')) {
  button.addEventListener('change', updatePage);
}
updatePage();
