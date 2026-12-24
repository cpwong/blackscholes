import { IV_PREMIUM_TOLERANCE, MAX_IMPLIED_VOLATILITY, solveImpliedVolatility } from './blackscholes.js';
import { pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const fields = pricingFields({ days: 'dte', strike: 'strike', stock: 'stock', interest: 'interest' });
const premium = document.getElementById('premium');
const inputs = [...Object.values(fields), premium];
const form = document.getElementById('iv-form');
const result = document.getElementById('volatility');
const feedback = document.getElementById('iv-feedback');

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function showResult(value, message = '', error = false) {
  result.textContent = value;
  result.dataset.state = error ? 'error' : '';
  feedback.hidden = !message;
  feedback.classList.toggle('text-danger', error);
  feedback.classList.toggle('text-muted', !error);
  feedback.textContent = message;
}

function calculate() {
  const invalid = validateFields(inputs);
  if (invalid) {
    showResult('—', 'Check the highlighted inputs.', true);
    invalid.focus();
    return false;
  }

  const entered = Object.fromEntries(Object.entries(fields).map(([name, input]) => [name, input.valueAsNumber]));
  const solution = solveImpliedVolatility(pricingInputs(entered), form.elements.radio.value, premium.valueAsNumber);
  switch (solution.status) {
    case 'solved':
      showResult((solution.volatility * 100).toFixed(2) + '%');
      break;
    case 'out-of-range': {
      // Round inward so a premium typed from the displayed range will be accepted.
      const minCents = Math.max(0, Math.ceil((solution.minPremium - IV_PREMIUM_TOLERANCE) * 100));
      const maxCents = Math.floor((solution.maxPremium + IV_PREMIUM_TOLERANCE) * 100);
      const range = minCents <= maxCents
        ? 'Enter a premium from ' + currency.format(minCents / 100) + ' to ' + currency.format(maxCents / 100) + '.'
        : 'The model’s price range contains no whole-cent premium.';
      showResult('No solution', 'Supported volatility is 0–' + (MAX_IMPLIED_VOLATILITY * 100) + '%. ' + range, true);
      break;
    }
    case 'indeterminate':
      showResult('No solution', 'The premium barely changes over the supported volatility range. Try an option with more time to expire or a strike closer to the stock price.', true);
      break;
    case 'no-convergence':
      showResult('No solution', 'The solver could not match this premium. Check the inputs or try a premium near the middle of the model’s price range.', true);
      break;
    default:
      showResult('No solution', 'Check that the stock price, strike, interest rate, and days to expiration are within a usable range.', true);
  }
  return true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (calculate()) result.focus();
});
form.addEventListener('input', () => {
  const invalid = validateFields(inputs);
  showResult('—', invalid ? 'Check the highlighted inputs.' : 'Inputs changed. Select Calculate to update.', Boolean(invalid));
});
calculate();
