import {
  impliedVolatilityPremiumRange, IV_PREMIUM_TOLERANCE, MAX_IMPLIED_VOLATILITY, priceOptions, solveImpliedVolatility,
} from './blackscholes.js';
import { applyStockQuote, DEFAULT_SCENARIO, pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const fields = pricingFields({ days: 'dte', strike: 'strike', stock: 'stock', interest: 'interest' });
const contractFields = Object.values(fields);
const premium = document.getElementById('premium');
const inputs = [...contractFields, premium];
const form = document.getElementById('iv-form');
const result = document.getElementById('volatility');
const feedback = document.getElementById('iv-feedback');
const premiumRange = document.getElementById('iv-premium-range');
const adjustment = document.getElementById('iv-adjustment');

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const supportedIV = '0–' + (MAX_IMPLIED_VOLATILITY * 100) + '%';
let seedPremium = false;

function readContract() {
  return pricingInputs(Object.fromEntries(Object.entries(fields).map(([name, input]) => [name, input.valueAsNumber])));
}

function wholeCentRange(contract, type) {
  const range = impliedVolatilityPremiumRange(contract, type);
  if (!range || range.maxPremium - range.minPremium <= IV_PREMIUM_TOLERANCE) return null;

  // Round inward so a premium entered anywhere in the displayed range is accepted.
  const minCents = Math.max(0, Math.ceil((range.minPremium - IV_PREMIUM_TOLERANCE) * 100));
  const maxCents = Math.floor((range.maxPremium + IV_PREMIUM_TOLERANCE) * 100);
  return minCents <= maxCents ? { min: minCents / 100, max: maxCents / 100 } : null;
}

function showAdjustment(message) {
  adjustment.hidden = !message;
  adjustment.textContent = message;
}

function updateScenario(centerStrike = false) {
  const messages = [];
  const stock = fields.stock.valueAsNumber;
  const nearTheMoney = stock >= 10 ? Math.round(stock) : stock;
  if (centerStrike && fields.stock.validity.valid) {
    fields.strike.value = nearTheMoney.toFixed(2);
    seedPremium = true;
    messages.push('Strike set near the stock price.');
  }

  premiumRange.hidden = true;
  if (contractFields.every((input) => input.validity.valid)) {
    const type = form.elements.radio.value;
    let contract = readContract();
    let range = wholeCentRange(contract, type);
    if (!range && contract.strike !== nearTheMoney) {
      const nearTheMoneyContract = { ...contract, strike: nearTheMoney };
      range = wholeCentRange(nearTheMoneyContract, type);
      if (range) {
        fields.strike.value = nearTheMoney.toFixed(2);
        contract = nearTheMoneyContract;
        messages.push('Strike moved near the stock price to find a usable premium range.');
      }
    }

    if (range) {
      premiumRange.textContent = currency.format(range.min) + ' to ' + currency.format(range.max) + ' for ' + supportedIV + ' IV.';
      premiumRange.hidden = false;
      const entered = premium.valueAsNumber;
      if (seedPremium) {
        const estimate = Math.round(priceOptions(contract)[type].premium * 100) / 100;
        premium.value = Math.min(range.max, Math.max(range.min, estimate)).toFixed(2);
        messages.push('Premium estimated using ' + DEFAULT_SCENARIO.volatility + '% IV.');
        seedPremium = false;
      } else if (Number.isFinite(entered) && (entered < range.min || entered > range.max)) {
        const adjusted = Math.min(range.max, Math.max(range.min, entered));
        premium.value = adjusted.toFixed(2);
        messages.push('Premium adjusted to ' + currency.format(adjusted) + ' to fit the supported IV range.');
      }
    }
  }
  if (messages.length) showAdjustment(messages.join(' '));
}

function showResult(value, message = '', error = false) {
  result.textContent = value;
  result.dataset.state = error ? 'error' : '';
  feedback.hidden = !message;
  feedback.classList.toggle('text-danger', error);
  feedback.classList.toggle('text-muted', !error);
  feedback.textContent = message;
}

function calculate(centerStrike = false) {
  updateScenario(centerStrike);
  const invalid = validateFields(inputs);
  if (invalid) {
    showResult('—', 'Check the highlighted inputs.', true);
    invalid.focus();
    return false;
  }

  const solution = solveImpliedVolatility(readContract(), form.elements.radio.value, premium.valueAsNumber);
  switch (solution.status) {
    case 'solved':
      showResult((solution.volatility * 100).toFixed(2) + '%');
      break;
    case 'out-of-range':
      showResult('No solution', 'This contract has no usable whole-cent premium within ' + supportedIV + ' IV. Try a different strike or expiry.', true);
      break;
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
function showStaleResult() {
  const invalid = validateFields(inputs);
  showResult('—', invalid ? 'Check the highlighted inputs.' : 'Inputs changed. Select Calculate to update.', Boolean(invalid));
}

form.addEventListener('input', (event) => {
  showAdjustment('');
  if (event.target === fields.stock) {
    updateScenario(true);
  } else if (event.target === premium) {
    seedPremium = false;
  } else {
    premiumRange.hidden = true;
  }
  showStaleResult();
});

calculate(applyStockQuote(fields.stock));
