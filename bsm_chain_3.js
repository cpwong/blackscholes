import { priceOptions } from './blackscholes.js';
import { applyStockQuote, DEFAULT_SCENARIO, formatNumber, pricingFields, pricingInputs, validateFields } from './bsm_ui.js';

const form = document.getElementById('chain-form');
const valuationDate = document.getElementById('current-date');
const firstExpiration = document.getElementById('expiry-date');
const offset = document.getElementById('expiration-offset');
const summary = document.getElementById('expiration-summary');
const jump = document.getElementById('jump-to-strike');
const strikeToggle = document.getElementById('show-strikes');
const greekToggle = document.getElementById('show-chain-greeks');
const resultHeading = document.getElementById('chain-results');
const table = document.querySelector('.chain-table-scroll');
const greekHeadings = table.querySelectorAll('thead [data-greek]');
const greekHelp = document.getElementById('chain-units');
const feedback = document.getElementById('chain-feedback');
const body = document.querySelector('#option-chain tbody');

const fields = pricingFields({ stock: 'stock-price', volatility: 'volatility' });
const inputs = [valuationDate, firstExpiration, fields.stock, fields.volatility];
document.getElementById('chain-rate').textContent = DEFAULT_SCENARIO.interest + '%';

const millisecondsPerDay = 86_400_000;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const today = new Date();
valuationDate.value = today.toISOString().slice(0, 10);
firstExpiration.value = new Date(today.getTime() + 30 * millisecondsPerDay).toISOString().slice(0, 10);

const strikeCount = 41;
const compactStrikeCount = 7;
let applied;
let showAllStrikes = false;
let showGreeks = false;

function validateDatesAndPrices() {
  firstExpiration.min = valuationDate.value;
  return validateFields(inputs);
}

function showPendingEdits() {
  const pending = !applied || inputs.some((input, index) => input.valueAsNumber !== applied[index]);
  offset.disabled = pending;
  feedback.hidden = !pending;
  if (pending && applied) {
    const [valuation, , stock, volatility] = applied;
    feedback.textContent = 'Showing the last applied inputs ($' + formatNumber(stock, 2) +
      ' stock, ' + volatility + '% volatility, ' + dateFormat.format(valuation) +
      ' valuation). Select Update chain to use your edits.';
  } else {
    feedback.textContent = '';
  }
}

function applyInputs() {
  const invalid = validateDatesAndPrices();
  if (invalid) {
    showPendingEdits();
    invalid.focus();
    return false;
  }
  applied = inputs.map((input) => input.valueAsNumber);
  showPendingEdits();
  renderChain();
  return true;
}

function renderChain() {
  const [valuation, firstExpiry, stock, volatility] = applied;
  const expiration = firstExpiry + Number(offset.value) * millisecondsPerDay;
  const days = (expiration - valuation) / millisecondsPerDay;
  summary.textContent = dateFormat.format(expiration) + ' · ' + days + (days === 1 ? ' day to expiry' : ' days to expiry');

  const closestStrike = Math.max(1, Math.round(stock));
  const firstStrike = Math.max(1, closestStrike - Math.floor(strikeCount / 2));
  const compactStart = Math.max(firstStrike, closestStrike - Math.floor(compactStrikeCount / 2));
  const start = showAllStrikes ? firstStrike : compactStart;
  const count = showAllStrikes ? strikeCount : compactStrikeCount;
  const rows = document.createDocumentFragment();
  for (let index = 0; index < count; index++) {
    const strike = start + index;
    const { call, put, gamma, vega } = priceOptions(pricingInputs({ stock, strike, days, volatility }));

    const row = rows.appendChild(document.createElement('tr'));
    row.insertCell().textContent = formatNumber(call.premium, 2);
    function addGreek(value) {
      const cell = row.insertCell();
      cell.hidden = !showGreeks;
      cell.textContent = formatNumber(value, 4);
    }
    addGreek(call.delta);
    addGreek(call.theta);
    const strikeCell = row.appendChild(document.createElement('th'));
    strikeCell.scope = 'row';
    strikeCell.className = 'strike-column';
    strikeCell.textContent = strike.toFixed(2);
    if (strike === closestStrike) {
      row.classList.add('closest-row');
      strikeCell.id = 'closest-strike';
      strikeCell.tabIndex = -1;
      const label = strikeCell.appendChild(document.createElement('span'));
      label.className = 'closest-label';
      label.textContent = 'Closest';
    }
    row.insertCell().textContent = formatNumber(put.premium, 2);
    addGreek(put.delta);
    addGreek(put.theta);
    addGreek(gamma);
    addGreek(vega);
  }
  body.replaceChildren(rows);
  jump.textContent = 'Jump to $' + closestStrike.toFixed(2) + ' strike';
  jump.hidden = !showAllStrikes;
  for (const heading of greekHeadings) heading.hidden = !showGreeks;
  greekHelp.hidden = !showGreeks;
  if (!showGreeks) table.scrollLeft = 0;
  if (!showAllStrikes) table.scrollTop = 0;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (applyInputs()) {
    resultHeading.focus({ preventScroll: !window.matchMedia('(max-width: 47.99rem)').matches });
  }
});
form.addEventListener('input', () => {
  validateDatesAndPrices();
  showPendingEdits();
});
offset.addEventListener('change', renderChain);
strikeToggle.addEventListener('click', () => {
  showAllStrikes = !showAllStrikes;
  strikeToggle.setAttribute('aria-expanded', String(showAllStrikes));
  strikeToggle.textContent = showAllStrikes ? 'Show 7 closest strikes' : 'Show all 41 strikes';
  renderChain();
});
greekToggle.addEventListener('click', () => {
  showGreeks = !showGreeks;
  greekToggle.setAttribute('aria-expanded', String(showGreeks));
  greekToggle.textContent = showGreeks ? 'Hide Greeks' : 'Show Greeks';
  renderChain();
});
jump.addEventListener('click', () => {
  const strike = document.getElementById('closest-strike');
  strike.focus({ preventScroll: true });
  strike.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
});
applyStockQuote(fields.stock);
applyInputs();
