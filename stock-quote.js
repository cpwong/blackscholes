import { quoteRoute } from './stock-quote-config.js';
import { applyStockQuote, describeStockQuote, readStockQuote, saveStockQuote, STOCK_SYMBOL_PATTERN } from './bsm_ui.js';

const endpoint = 'https://finnhub.io/api/v1/quote';
const sitePath = new URL('./', location.href).pathname;
const keySlot = 'ptt-options:finnhub-key:' + sitePath;
const limitSlot = 'ptt-options:finnhub-retry:' + (quoteRoute ? 'environment:' : 'browser:') + sitePath;
const retryTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

function readSession(name) {
  try {
    return sessionStorage.getItem(name);
  } catch {
    return null;
  }
}

function writeSession(name, value) {
  try {
    if (value) sessionStorage.setItem(name, value);
    else sessionStorage.removeItem(name);
    return true;
  } catch {
    // Storage can be unavailable, so the page also keeps its current state in memory.
    return false;
  }
}

async function getQuote(symbol, key, signal) {
  const url = new URL(quoteRoute || endpoint, location.href);
  url.searchParams.set('symbol', symbol);
  // Finnhub's cross-origin preflight does not allow the custom token header.
  if (!quoteRoute) url.searchParams.set('token', key);
  let response;
  try {
    response = await fetch(url, {
      signal,
      cache: 'no-store',
      credentials: quoteRoute ? 'same-origin' : 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
  } catch {
    if (signal.reason?.name === 'TimeoutError') throw new Error('The quote request timed out. Try again.');
    throw new Error('Could not connect to Finnhub. Try again or enter a price manually.');
  }

  if (response.status === 401 || response.status === 403) {
    const error = new Error(quoteRoute
      ? 'Finnhub did not accept the environment key for this quote.'
      : 'Finnhub did not accept this API key for the quote.');
    error.status = response.status;
    throw error;
  }
  if (response.status === 429) {
    const error = new Error('Finnhub’s quote limit was reached.');
    error.status = 429;
    error.retryAfter = response.headers.get('Retry-After');
    throw error;
  }
  if (!response.ok) throw new Error('Finnhub could not return a quote. Try again or enter a price manually.');

  const data = await response.json().catch(() => null);
  if (signal.reason?.name === 'TimeoutError') throw new Error('The quote request timed out. Try again.');
  const timestamp = new Date(data?.t * 1000);
  if (!Number.isFinite(data?.c) || data.c <= 0 || !Number.isFinite(data?.t) ||
      data.t <= 0 || !Number.isFinite(timestamp.getTime())) {
    throw new Error('No recent quote was found for ' + symbol + '. Check the US stock or ETF symbol.');
  }

  const price = Number(data.c.toFixed(2));
  if (price < 0.01 || price >= 1e21) throw new Error('This quote is outside the supported price range.');
  return { symbol, price, timestamp: timestamp.getTime() };
}

for (const host of document.querySelectorAll('[data-stock-quote]')) {
  const stock = document.getElementById(host.dataset.stockQuote);
  host.innerHTML = `
    <details class="disclosure quote-lookup">
      <summary><span>Look up a ticker <span class="quote-selected-symbol" hidden></span></span></summary>
      <form class="disclosure-body" novalidate>
        <div class="quote-fields">
          <div class="field">
            <label for="quote-symbol">US stock or ETF ticker</label>
            <input id="quote-symbol" type="text" placeholder="e.g. AAPL or SPY" autocapitalize="characters"
              autocomplete="off" spellcheck="false" maxlength="14" aria-describedby="quote-status" required>
          </div>
          <div class="quote-key-entry">
            <div class="field">
              <label for="quote-key">Finnhub API key</label>
              <input id="quote-key" type="password" autocomplete="off" autocapitalize="none"
                spellcheck="false" aria-describedby="quote-key-help quote-status" required>
            </div>
            <p class="help-text mt-2" id="quote-key-help">
              A working key is remembered for this tab. <a href="https://finnhub.io/register" target="_blank" rel="noopener noreferrer">Get a Finnhub key</a>.
            </p>
          </div>
          <div class="quote-key-saved" hidden>
            <p class="help-text"></p>
            <button type="button" class="button button-secondary">Forget key</button>
          </div>
        </div>
        <p class="help-text quote-environment-key mt-2" hidden>Using the Finnhub key from this environment.</p>
        <button type="submit" class="button button-secondary mt-2">Get quote</button>
        <p class="quote-limit-notice mt-2 mb-0" role="alert" hidden></p>
        <p id="quote-status" class="quote-status help-text mt-2 mb-0" role="status" aria-atomic="true"></p>
      </form>
    </details>`;

  const form = host.querySelector('form');
  const ticker = host.querySelector('#quote-symbol');
  const credential = host.querySelector('#quote-key');
  const keyEntry = host.querySelector('.quote-key-entry');
  const savedKeyPanel = host.querySelector('.quote-key-saved');
  const forget = savedKeyPanel.querySelector('button');
  const submit = host.querySelector('button[type="submit"]');
  const status = host.querySelector('.quote-status');
  const selectedSymbol = host.querySelector('.quote-selected-symbol');
  const limitNotice = host.querySelector('.quote-limit-notice');
  let request;
  let applyingQuote = false;
  let retryTimer;
  let retryUntil = Number(readSession(limitSlot)) || 0;
  let rememberedKey = quoteRoute ? '' : (readSession(keySlot) ?? '');
  let sharedQuote = readStockQuote();

  function showAppliedQuote(quote) {
    ticker.value = quote.symbol;
    selectedSymbol.hidden = false;
    selectedSymbol.textContent = ' · ' + quote.symbol;
    showStatus(describeStockQuote(quote) + ' Stock price updated.');
  }

  function applyAndNotify(quote) {
    if (!applyStockQuote(stock, quote)) return false;

    applyingQuote = true;
    try {
      stock.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      applyingQuote = false;
    }
    return true;
  }

  function showKeyControls(savedForTab) {
    keyEntry.hidden = Boolean(quoteRoute || rememberedKey);
    credential.disabled = keyEntry.hidden;
    savedKeyPanel.hidden = !rememberedKey;
    savedKeyPanel.querySelector('p').textContent = savedForTab ? 'Key remembered in this tab.' : 'Key ready on this page.';
  }

  function rememberKey(key) {
    rememberedKey = key;
    credential.value = '';
    credential.removeAttribute('aria-invalid');
    showKeyControls(writeSession(keySlot, key));
  }

  function updateQuoteButton() {
    submit.disabled = Boolean(request) || retryUntil > Date.now();
  }

  function showRateLimit() {
    clearTimeout(retryTimer);
    const remaining = retryUntil - Date.now();
    const hasLimit = remaining > 0 && Number.isFinite(new Date(retryUntil).getTime());
    limitNotice.hidden = !hasLimit;
    if (!hasLimit) retryUntil = 0;
    updateQuoteButton();
    if (hasLimit) {
      limitNotice.textContent = 'Finnhub’s quote limit was reached. Try again after ' +
        retryTime.format(retryUntil) + '.';
      retryTimer = setTimeout(showRateLimit, Math.min(remaining, 2_147_483_647));
    }
  }

  showKeyControls(Boolean(rememberedKey));
  host.querySelector('.quote-environment-key').hidden = !quoteRoute;
  showRateLimit();
  if (sharedQuote && stock.valueAsNumber === sharedQuote.price) showAppliedQuote(sharedQuote);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (!quoteRoute) {
      rememberedKey = readSession(keySlot) ?? '';
      showKeyControls(Boolean(rememberedKey));
    }
    retryUntil = Number(readSession(limitSlot)) || 0;
    showRateLimit();

    const latest = readStockQuote();
    if (latest && (!sharedQuote || latest.symbol !== sharedQuote.symbol || latest.price !== sharedQuote.price ||
        latest.timestamp !== sharedQuote.timestamp)) {
      sharedQuote = latest;
      cancelLookup();
      if (applyAndNotify(latest)) showAppliedQuote(latest);
    }
  });

  function showStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle('text-danger', error);
  }

  function cancelLookup() {
    request?.abort();
    request = undefined;
    updateQuoteButton();
    showStatus('');
  }

  form.addEventListener('input', (event) => {
    event.target.removeAttribute('aria-invalid');
    cancelLookup();
  });
  function onManualStockEdit() {
    selectedSymbol.hidden = true;
    cancelLookup();
  }

  stock.addEventListener('input', () => {
    if (!applyingQuote) onManualStockEdit();
  });
  stock.form?.addEventListener('reset', onManualStockEdit);
  forget.addEventListener('click', () => {
    cancelLookup();
    rememberKey('');
    retryUntil = 0;
    writeSession(limitSlot, '');
    showRateLimit();
    credential.focus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    cancelLookup();
    if (retryUntil > Date.now()) return;
    const symbol = ticker.value.trim().toUpperCase();
    const key = rememberedKey || credential.value.trim();
    if (!STOCK_SYMBOL_PATTERN.test(symbol)) {
      ticker.setAttribute('aria-invalid', 'true');
      showStatus('Enter a US stock or ETF ticker such as AAPL, SPY, or BRK.B.', true);
      ticker.focus();
      return;
    }
    if (!quoteRoute && !key) {
      credential.setAttribute('aria-invalid', 'true');
      showStatus('Enter a Finnhub API key to get a quote.', true);
      credential.focus();
      return;
    }

    ticker.value = symbol;
    const controller = new AbortController();
    request = controller;
    const timeout = setTimeout(() => controller.abort(new DOMException('Quote request timed out', 'TimeoutError')), 10_000);
    submit.disabled = true;
    showStatus('Looking up ' + symbol + '…');

    try {
      const quote = await getQuote(symbol, key, controller.signal);
      if (request !== controller) return;
      if (!quoteRoute && !rememberedKey) rememberKey(key);

      if (!applyAndNotify(quote)) {
        showStatus('The quote is outside the range of this stock-price field.', true);
        return;
      }

      sharedQuote = quote;
      saveStockQuote(quote);
      showAppliedQuote(quote);
    } catch (error) {
      if (request === controller) {
        if (error.status === 429) {
          const now = Date.now();
          const retry = error.retryAfter?.trim();
          const wait = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - now;
          const delay = wait >= 0 && Number.isFinite(new Date(now + wait).getTime()) ? Math.max(1000, wait) : 60_000;
          retryUntil = now + delay;
          writeSession(limitSlot, String(retryUntil));
          showStatus('');
          showRateLimit();
        } else {
          if (error.status === 401 && !quoteRoute && rememberedKey === key) rememberKey('');
          showStatus(error.message, true);
        }
      }
    } finally {
      clearTimeout(timeout);
      if (request === controller) {
        request = undefined;
        updateQuoteButton();
      }
    }
  });
}
