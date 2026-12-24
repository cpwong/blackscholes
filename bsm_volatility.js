import { optionBSM, calculateIV } from './blackscholes.js';

const form = document.getElementById('iv-form');
const result = document.getElementById('volatility');

function updatePage() {
  const [days, strike, stock, interest, premium] = ['dte', 'strike', 'stock', 'interest', 'premium']
    .map((id) => document.getElementById(id).valueAsNumber);
  Object.assign(optionBSM, { time: days / 365, strike, stock, rate: interest / 100 });

  const type = form.elements.radio.value;
  const volatility = calculateIV(type, premium);
  result.textContent = volatility === 'NA' ? 'No solution' : (volatility * 100).toFixed(2) + '%';
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  updatePage();
});
updatePage();
