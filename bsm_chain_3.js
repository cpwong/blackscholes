import { optionBSM } from './blackscholes.js';

const form = document.getElementById('chain-form');
const valuationDate = document.getElementById('current-date');
const firstExpiration = document.getElementById('expiry-date');
const offset = document.getElementById('expiration-offset');
const summary = document.getElementById('expiration-summary');
const body = document.querySelector('#option-chain tbody');

const millisecondsPerDay = 86_400_000;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const today = new Date();
valuationDate.value = today.toISOString().slice(0, 10);
firstExpiration.value = new Date(today.getTime() + 30 * millisecondsPerDay).toISOString().slice(0, 10);

let inputs;
function applyInputs() {
  firstExpiration.min = valuationDate.value;
  if (!form.reportValidity()) return;
  inputs = {
    valuation: valuationDate.valueAsNumber,
    expiration: firstExpiration.valueAsNumber,
    stock: document.getElementById('stock-price').valueAsNumber,
    vol: document.getElementById('volatility').valueAsNumber / 100,
  };
  renderChain();
}

function formatGreek(value) {
  return Number.isFinite(value) ? value.toFixed(4) : '—';
}

function renderChain() {
  const expiration = inputs.expiration + Number(offset.value) * millisecondsPerDay;
  const days = (expiration - inputs.valuation) / millisecondsPerDay;
  summary.textContent = dateFormat.format(expiration) + ' · ' + days + (days === 1 ? ' day to expiry' : ' days to expiry');

  const model = { ...optionBSM, stock: inputs.stock, vol: inputs.vol, time: days / 365 };
  const firstStrike = Math.max(1, Math.round(model.stock) - 20);
  const rows = document.createDocumentFragment();
  for (let index = 0; index < 41; index++) {
    const strike = firstStrike + index;
    model.strike = strike;
    model.calculate();

    const row = rows.appendChild(document.createElement('tr'));
    row.insertCell().textContent = model.callPrice.toFixed(2);
    row.insertCell().textContent = formatGreek(model.callDelta);
    row.insertCell().textContent = formatGreek(model.callTheta);
    const strikeCell = row.appendChild(document.createElement('th'));
    strikeCell.scope = 'row';
    strikeCell.className = 'strike-column';
    strikeCell.textContent = strike.toFixed(2);
    row.insertCell().textContent = model.putPrice.toFixed(2);
    row.insertCell().textContent = formatGreek(model.putDelta);
    row.insertCell().textContent = formatGreek(model.putTheta);
    row.insertCell().textContent = formatGreek(model.gamma);
    row.insertCell().textContent = formatGreek(model.vega);
  }
  body.replaceChildren(rows);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  applyInputs();
});
valuationDate.addEventListener('change', () => {
  firstExpiration.min = valuationDate.value;
});
offset.addEventListener('change', renderChain);
applyInputs();
