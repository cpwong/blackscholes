import { optionBSM } from './blackscholes.js';

const form = document.getElementById('simulator-inputs');
const strike = document.getElementById('strike');
const useCall = document.getElementById('button-call');
const pairs = ['stock', 'dte', 'vol'].map((id) => ({
  input: document.getElementById(id),
  slider: document.getElementById('slider-' + id),
}));

const chart = document.querySelector('.premium-chart');
const chartTracks = chart.querySelectorAll('.chart-track');
const options = ['call', 'put'];
const components = { int: 'Int', ext: 'Ext' };

function updatePage() {
  const [stock, days, volatility] = pairs.map(({ input }) => input.valueAsNumber);
  Object.assign(optionBSM, { stock, strike: Number(strike.value), time: days / 365, vol: volatility / 100 });
  optionBSM.calculate();

  const left = Math.min(0, optionBSM.callExt, optionBSM.putExt);
  const right = Math.max(optionBSM.callInt, optionBSM.putInt, optionBSM.callPrice, optionBSM.putPrice);
  const span = (right - left) || 1;
  for (const track of chartTracks) track.style.setProperty('--zero', (-left / span) * 100 + '%');

  for (const type of options) {
    document.getElementById(type).textContent = optionBSM[type + 'Price'].toFixed(2);
    for (const [suffix, property] of Object.entries(components)) {
      const id = type + '-' + suffix;
      const value = optionBSM[type + property];
      document.getElementById(id).textContent = value.toFixed(2);

      const segment = document.getElementById('chart-' + id);
      const start = suffix === 'int' ? 0 : (value < 0 ? value : optionBSM[type + 'Int']);
      segment.style.left = ((start - left) / span) * 100 + '%';
      segment.style.width = (Math.abs(value) / span) * 100 + '%';
    }
  }

  const type = useCall.checked ? 'call' : 'put';
  const greeks = {
    delta: optionBSM[type + 'Delta'],
    theta: optionBSM[type + 'Theta'],
    gamma: optionBSM.gamma,
    vega: optionBSM.vega,
  };
  for (const [key, value] of Object.entries(greeks)) {
    document.getElementById('gauge-' + key).textContent = Number.isFinite(value) ? value.toFixed(4) : '—';
  }
}

for (const { input, slider } of pairs) {
  slider.addEventListener('input', () => {
    input.value = slider.value;
    if (form.checkValidity()) updatePage();
  });
  input.addEventListener('input', () => {
    if (input.validity.valid) slider.value = input.value;
    if (form.checkValidity()) updatePage();
  });
}
form.addEventListener('submit', (event) => event.preventDefault());
strike.addEventListener('change', () => {
  if (form.checkValidity()) updatePage();
});
for (const button of document.querySelectorAll('[name="option-type"]')) {
  button.addEventListener('change', () => {
    if (form.checkValidity()) updatePage();
  });
}

updatePage();
