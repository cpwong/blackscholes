import { optionBSM } from './blackscholes.js';

const inputs = ['dte', 'strike', 'stock', 'interest', 'volatility'].map((id) =>
  document.getElementById(id)
);

const amounts = {
  'call-premium': 'callPrice',
  'call-intrinsic': 'callInt',
  'call-extrinsic': 'callExt',
  'put-premium': 'putPrice',
  'put-intrinsic': 'putInt',
  'put-extrinsic': 'putExt',
};

const greeks = {
  'call-delta': 'callDelta',
  'call-theta': 'callTheta',
  'put-delta': 'putDelta',
  'put-theta': 'putTheta',
  gamma: 'gamma',
  vega: 'vega',
};

function updatePage() {
  const valid = inputs.every((input) => input.validity.valid);
  if (valid) {
    const [days, strike, stock, interest, volatility] = inputs.map((input) => input.valueAsNumber);
    Object.assign(optionBSM, { time: days / 365, strike, stock, rate: interest / 100, vol: volatility / 100 });
    optionBSM.calculate();
  }

  for (const [id, property] of Object.entries(amounts)) {
    document.getElementById(id).textContent = valid ? '$ ' + optionBSM[property].toFixed(2) : '—';
  }
  for (const [id, property] of Object.entries(greeks)) {
    const value = optionBSM[property];
    document.getElementById(id).textContent = valid && Number.isFinite(value) ? value.toFixed(4) : '—';
  }
}

for (const input of inputs) input.addEventListener('input', updatePage);
updatePage();
