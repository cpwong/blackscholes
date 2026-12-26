import { priceOptions } from './blackscholes.js';
import { DEFAULT_SCENARIO, describeStockQuote, pricingInputs, readStockQuote } from './bsm_ui.js';

const canvas = document.querySelector('.hero-chart canvas');
const scenarios = Array.from({ length: 51 }, (_, index) => {
  const stock = 75 + index;
  return priceOptions(pricingInputs({ ...DEFAULT_SCENARIO, stock }));
});
const maximum = Math.ceil(Math.max(...scenarios.flatMap(({ call, put }) => [call.premium, put.premium])) / 10) * 10;

new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);

  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const left = 34;
  const right = width - 17;
  const top = 9;
  const bottom = height - 22;
  const x = (index) => left + (right - left) * index / (scenarios.length - 1);
  const y = (premium) => bottom - (bottom - top) * premium / maximum;

  context.font = '11px system-ui, sans-serif';
  context.fillStyle = '#bdcfd8';
  context.strokeStyle = '#365362';
  context.textBaseline = 'middle';

  for (let value = 0; value <= maximum; value += 10) {
    context.textAlign = 'right';
    context.fillText('$' + value, left - 6, y(value));
    context.beginPath();
    context.moveTo(left, y(value));
    context.lineTo(right, y(value));
    context.stroke();
  }

  context.textAlign = 'center';
  for (const index of [0, 25, 50]) context.fillText('$' + (75 + index), x(index), bottom + 14);

  context.lineWidth = 2.5;
  for (const [type, color] of [['call', '#87e4cc'], ['put', '#f5b892']]) {
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(x(0), y(scenarios[0][type].premium));
    for (let index = 1; index < scenarios.length; index++) context.lineTo(x(index), y(scenarios[index][type].premium));
    context.stroke();
  }
}).observe(canvas);

const quoteNotice = document.getElementById('home-stock-quote');
function showLastQuote() {
  const quote = readStockQuote();
  quoteNotice.hidden = !quote;
  quoteNotice.textContent = quote ? describeStockQuote(quote) : '';
}

showLastQuote();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) showLastQuote();
});
