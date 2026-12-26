import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const routes = [
  ['Home', '/', 'Workshop Tools | PTT Options'],
  ['Calculator', '/bsm_calculator.html', 'Option Pricing Calculator | PTT Options'],
  ['Implied Volatility', '/bsm_volatility.html', 'Implied Volatility Calculator | PTT Options'],
  ['Option Chain', '/bsm_chain_3.html', 'Option Chain | PTT Options'],
  ['Simulator', '/bsm_interact.html', 'Simulator | PTT Options'],
];

async function startServer(t) {
  // Use the same Python static server as local development, with an OS-assigned port.
  const launch = [
    'from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer',
    'with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:',
    '    print(server.server_port, flush=True)',
    '    server.serve_forever()',
  ].join('\n');
  const server = spawn('python3', ['-c', launch], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let diagnostics = '';
  server.stderr.on('data', (chunk) => {
    diagnostics = (diagnostics + chunk).slice(-2000);
  });
  t.after(() => server.kill());
  const [port] = await Promise.race([
    once(server.stdout, 'data', { signal: AbortSignal.timeout(10_000) }),
    once(server, 'close').then(([code]) => {
      throw new Error('Static server exited before startup with code ' + code + '\n' + diagnostics);
    }),
  ]);
  const portNumber = Number(port.toString().trim());
  assert.ok(Number.isInteger(portNumber) && portNumber > 0, 'Static server did not report a usable port');
  return 'http://127.0.0.1:' + portNumber;
}

test('the supported tools work with only local assets', { timeout: 45_000 }, async (t) => {
  const base = await startServer(t);
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 1280, height: 840 }, serviceWorkers: 'block' });
  const external = [];
  const errors = [];
  await context.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === base) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5_000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && new URL(response.url()).origin === base) {
      errors.push(response.status() + ' ' + response.url());
    }
  });

  async function open(path) {
    const response = await page.goto(base + path);
    assert.equal(response?.status(), 200, path);
  }

  async function text(selector) {
    return page.locator(selector).innerText();
  }

  await t.test('all five pages have consistent navigation and a working keyboard skip link', async () => {
    for (const [name, path, title] of routes) {
      await open(path);
      assert.equal(await page.title(), title);
      const nav = page.getByRole('navigation', { name: 'Workshop tools' });
      assert.deepEqual(await nav.locator('ul a').allTextContents(), routes.map(([label]) => label));
      assert.equal(await nav.locator('[aria-current="page"]').innerText(), name);
      assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);

      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Skip to content');
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'main-content');
    }
    await open('/');
    for (const [name, path] of routes.slice(1)) {
      const link = page.getByRole('main').getByRole('link', { name: new RegExp(name) });
      assert.equal(await link.getAttribute('href'), path.slice(1));
    }
  });

  await t.test('the Calculator recalculates and clears results for invalid inputs', async () => {
    await open('/bsm_calculator.html');
    assert.equal(await text('#call-premium'), '$ 4.51');
    assert.equal(await text('#put-premium'), '$ 3.42');
    assert.equal(await page.getByLabel('Annual interest rate (%)').inputValue(), '4.45');
    const stock = page.getByLabel('Stock price ($)');
    await stock.fill('110');
    assert.equal(await page.locator('#put-extrinsic').isVisible(), false);
    assert.equal(await page.getByLabel('Annual interest rate (%)').isVisible(), false);
    await page.getByText('Premium breakdown', { exact: true }).click();
    assert.equal(await text('#put-extrinsic'), '$ 0.75');
    await page.getByText('Greeks', { exact: true }).click();
    assert.ok(await page.locator('#call-delta').isVisible());
    await stock.fill('');
    assert.equal(await stock.getAttribute('aria-invalid'), 'true');
    assert.equal(await stock.getAttribute('aria-describedby'), 'stock-error');
    assert.ok(await page.locator('#stock-error').isVisible());
    assert.equal(await text('#call-premium'), '—');
    await stock.fill('110');
    assert.equal(await text('#call-premium'), '$ 11.84');
    assert.equal(await page.locator('#stock-error').isVisible(), false);
  });

  await t.test('the IV calculator keeps valid premiums and adjusts premiums beyond its bounds', async () => {
    await open('/bsm_volatility.html');
    assert.equal(await page.getByLabel('Annual interest rate (%)').inputValue(), '4.45');
    const premium = page.getByLabel('Option premium ($)');
    const strike = page.getByLabel('Strike price ($)');
    const calculate = page.getByRole('button', { name: 'Calculate' });
    await premium.fill('4.51');
    assert.equal(await text('#volatility'), '—');
    await calculate.click();
    assert.equal(await premium.inputValue(), '4.51');
    assert.ok(Math.abs(Number.parseFloat(await text('#volatility')) - 20) < 0.05);
    await premium.fill('1000');
    await calculate.click();
    assert.equal(await premium.inputValue(), '68.11');
    assert.match(await text('#iv-adjustment'), /Premium adjusted to \$68\.11/);
    assert.match(await text('#iv-premium-range'), /\$1\.10 to \$68\.11 for 0–400% IV/);
    assert.ok(Number.parseFloat(await text('#volatility')) > 399);

    await premium.fill('0');
    await strike.fill('110');
    await page.getByRole('radio', { name: 'Put' }).check();
    await calculate.click();
    assert.equal(await strike.inputValue(), '110');
    assert.equal(await premium.inputValue(), '8.80');
    assert.ok(Number.parseFloat(await text('#volatility')) < 10);

    await premium.fill('');
    await calculate.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'premium');
    assert.ok(await page.locator('#premium-error').isVisible());
  });

  await t.test('the IV calculator centers the strike when stock changes or a strike gives no usable range', async () => {
    await open('/bsm_volatility.html');
    const stock = page.getByLabel('Stock price ($)');
    const strike = page.getByLabel('Strike price ($)');
    const premium = page.getByLabel('Option premium ($)');
    await stock.fill('4.23');
    await stock.press('Enter');
    assert.equal(Number(await strike.inputValue()), 4.23);
    assert.equal(Number(await premium.inputValue()), 0.19);
    assert.ok(Math.abs(Number.parseFloat(await text('#volatility')) - 20) < 1);

    await page.getByLabel('Days to expiry').fill('1');
    await strike.fill('10000');
    await page.getByRole('button', { name: 'Calculate' }).click();
    assert.equal(Number(await strike.inputValue()), 4.23);
    assert.match(await text('#iv-adjustment'), /Strike moved near the stock price/);
    assert.ok(Number.isFinite(Number.parseFloat(await text('#volatility'))));
  });

  await t.test('the Option Chain keeps applied inputs and jumps to the closest strike on mobile', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open('/bsm_chain_3.html');
    const expiration = page.getByLabel('Expiration', { exact: true });
    const update = page.getByRole('button', { name: 'Update chain' });
    assert.equal(await page.locator('tbody tr').count(), 7);
    assert.equal(await page.getByRole('columnheader').count(), 3);
    assert.equal(await page.getByLabel('Valuation date').isVisible(), false);
    await page.getByRole('button', { name: 'Show all 41 strikes' }).click();
    assert.equal(await page.locator('tbody tr').count(), 41);
    await page.getByRole('button', { name: 'Show Greeks' }).click();
    assert.equal(await page.getByRole('columnheader').count(), 9);
    await page.getByRole('button', { name: 'Hide Greeks' }).click();
    assert.equal(await page.getByRole('columnheader').count(), 3);
    assert.match(await text('#expiration-summary'), /30 days to expiry/);
    await expiration.selectOption('60');
    assert.match(await text('#expiration-summary'), /90 days to expiry/);

    await page.getByLabel('Stock price ($)').fill('110');
    assert.match(await text('#chain-feedback'), /last applied inputs \(\$100\.00 stock/);
    assert.ok(await expiration.isDisabled());
    await update.click();
    assert.equal(await page.locator('#chain-feedback').isVisible(), false);
    assert.equal(await expiration.isEnabled(), true);

    const jump = page.getByRole('button', { name: 'Jump to $110.00 strike' });
    await jump.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'closest-strike');
    assert.match(await text('#closest-strike'), /110\.00\s+Closest/);
    await page.waitForFunction(() => {
      const strike = document.getElementById('closest-strike').getBoundingClientRect();
      const header = document.querySelector('#option-chain thead').getBoundingClientRect();
      const table = document.querySelector('.chain-table-scroll');
      const viewport = table.getBoundingClientRect();
      return table.scrollTop > 0 && header.top >= viewport.top && header.bottom <= strike.top &&
        strike.left >= 0 && strike.bottom <= innerHeight && strike.right <= innerWidth;
    });

    await page.getByText('Model assumptions', { exact: true }).click();
    assert.equal(await text('#chain-rate'), '4.45%');
    await page.getByLabel('Valuation date').fill('2026-03-01');
    await page.getByLabel('First expiration').fill('2026-02-28');
    await update.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'expiry-date');
    assert.ok(await page.locator('#expiry-date-error').isVisible());
  });

  await t.test('the Simulator syncs sliders and restores the chart after invalid input', async () => {
    await open('/bsm_interact.html');
    assert.equal(await text('#call'), '4.51');
    assert.equal(await page.locator('.simulator-quote').evaluate((panel) => getComputedStyle(panel).position), 'sticky');
    const slider = page.getByRole('slider', { name: 'Stock price slider' });
    const stock = page.getByLabel('Stock price ($)');
    await slider.press('End');
    assert.equal(await stock.inputValue(), '150');
    assert.ok(Number.parseFloat(await text('#call')) > 50);
    await stock.fill('151');
    assert.equal(await text('#call'), '—');
    assert.equal(await page.locator('.premium-chart').isVisible(), false);
    await slider.press('Home');
    assert.equal(await stock.inputValue(), '50');
    assert.ok(await page.locator('.premium-chart').isVisible());
    assert.equal(await page.locator('#gauge-delta').isVisible(), false);
    await page.getByText('Greeks', { exact: true }).click();
    await page.getByRole('radio', { name: 'Put' }).check();
    assert.ok(Number.parseFloat(await text('#gauge-delta')) < 0);
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.waitForFunction(() => document.getElementById('call').textContent === '4.51');
    assert.equal(await stock.inputValue(), '100');
    assert.equal(await slider.inputValue(), '100');
  });

  await t.test('mobile navigation opens on demand and can be dismissed with Escape', async () => {
    await open('/');
    const menu = page.getByRole('button', { name: 'Tools' });
    const nav = page.getByRole('navigation', { name: 'Workshop tools' });
    assert.equal(await nav.getByRole('link', { name: 'Simulator' }).count(), 0);
    await menu.press('Enter');
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    await nav.getByRole('link', { name: 'Option Chain' }).press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'menu-toggle');
    await menu.click();
    await nav.getByRole('link', { name: 'Simulator' }).click();
    await page.waitForURL('**/bsm_interact.html');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  });

  await t.test('ticker lookup fills the stock price in all four tools', async () => {
    const requestPattern = 'https://finnhub.io/api/v1/quote?*';
    const mockKey = 'test-only-finnhub-key';
    const symbols = [];
    const unexpectedRequests = [];
    const cors = { 'access-control-allow-origin': '*' };
    let heldQuote;
    let sawHeldRequest;
    const heldRequest = new Promise((resolve) => { sawHeldRequest = resolve; });
    const releaseQuote = new Promise((resolve) => { heldQuote = resolve; });
    await page.route(requestPattern, async (route) => {
      const request = route.request();
      if (request.method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }

      const url = new URL(request.url());
      const symbol = url.searchParams.get('symbol');
      symbols.push(symbol);
      if (url.searchParams.get('token') !== mockKey || request.headers()['x-finnhub-token']) {
        unexpectedRequests.push(symbol);
      }
      if (symbol === 'QQQ') {
        sawHeldRequest();
        await releaseQuote;
        await route.fulfill({ headers: cors, json: { c: 519.76, t: 1766599200 } }).catch(() => {});
        return;
      }

      const responses = {
        AAPL: { c: 224.53, t: 1766599200 },
        SPY: { c: 582.18, t: 1766599200 },
        UNKNOWN: { c: 0, t: 0 },
      };
      await route.fulfill({
        status: symbol === 'SLOW' ? 429 : 200,
        headers: cors,
        json: responses[symbol] ?? {},
      });
    });

    async function enterTicker(symbol) {
      await page.getByLabel('US stock or ETF ticker').fill(symbol);
      await page.getByRole('button', { name: 'Get quote' }).click();
    }

    try {
      for (const [, path] of routes.slice(1)) {
        await open(path);
        await page.locator('.quote-lookup summary').click();
        const keyInput = page.getByLabel('Finnhub API key');
        if (path === '/bsm_calculator.html') {
          await keyInput.fill(mockKey);
        } else {
          assert.equal(await keyInput.isVisible(), false);
        }
        const chain = path === '/bsm_chain_3.html';
        const simulator = path === '/bsm_interact.html';
        const stock = page.getByLabel('Stock price ($)');
        const expected = simulator || chain ? '582.18' : '224.53';
        await enterTicker(simulator || chain ? 'spy' : 'aapl');
        await page.waitForFunction((value) => {
          const stockPrice = document.getElementById('stock') ?? document.getElementById('stock-price');
          return stockPrice.value === value &&
            !document.querySelector('.quote-lookup button[type="submit"]').disabled &&
            document.querySelector('.quote-status').textContent.includes('last price');
        }, expected);
        assert.match(await text('.quote-status'), /last price .* as of .* ET/);

        if (chain) assert.match(await text('#chain-feedback'), /last applied inputs/);
        if (path === '/bsm_volatility.html') {
          assert.match(await text('#iv-feedback'), /Inputs changed/);
          assert.equal(Number(await page.getByLabel('Strike price ($)').inputValue()), 225);
          assert.match(await text('#iv-adjustment'), /Premium estimated using 20% IV/);
          await page.getByRole('button', { name: 'Calculate' }).click();
          assert.ok(Math.abs(Number.parseFloat(await text('#volatility')) - 20) < 0.05);
        }
        if (simulator) {
          assert.equal(await page.locator('#slider-stock').inputValue(), '582.18');
          await page.getByLabel('Strike price ($)').fill('580');
          assert.ok(Number.parseFloat(await text('#call')) > 0);
          await page.getByRole('button', { name: 'Reset' }).click();
          await page.waitForFunction(() => document.getElementById('slider-stock').max === '150');
          assert.equal(await stock.inputValue(), '100');
          assert.equal(await text('.quote-status'), '');
        }
      }

      await open('/bsm_calculator.html');
      await page.locator('.quote-lookup summary').click();
      assert.equal(await page.getByLabel('Finnhub API key').isVisible(), false);
      await enterTicker('bad symbol');
      assert.match(await text('.quote-status'), /Enter a US stock or ETF ticker/);
      await enterTicker('UNKNOWN');
      await page.waitForFunction(() => document.querySelector('.quote-status').textContent.includes('No recent quote'));
      assert.equal(await page.getByLabel('Stock price ($)').inputValue(), '582.18');
      await enterTicker('QQQ');
      await heldRequest;
      await page.getByLabel('Stock price ($)').fill('107');
      heldQuote();
      assert.equal(await page.getByLabel('Stock price ($)').inputValue(), '107');
      assert.equal(await text('.quote-status'), '');
      await enterTicker('SLOW');
      const notice = page.getByRole('alert');
      await notice.waitFor({ state: 'visible' });
      assert.match(await notice.innerText(), /quote limit was reached/);
      assert.ok(await page.getByRole('button', { name: 'Get quote' }).isDisabled());
      await page.getByRole('button', { name: 'Forget key' }).click();
      assert.equal(await notice.isVisible(), false);
      assert.equal(await page.getByLabel('Finnhub API key').inputValue(), '');
      assert.deepEqual(symbols, ['AAPL', 'AAPL', 'SPY', 'SPY', 'UNKNOWN', 'QQQ', 'SLOW']);
      assert.deepEqual(unexpectedRequests, []);
    } finally {
      heldQuote();
      await page.unroute(requestPattern);
    }
  });

  await t.test('the environment quote is shared across tools without another API request', async () => {
    const managedPage = await context.newPage();
    try {
      await managedPage.clock.install();
      await managedPage.route('**/stock-quote-config.js', (route) => route.fulfill({
        contentType: 'text/javascript',
        body: 'export const quoteRoute = "api/stock-quote";',
      }));
      const queries = [];
      await managedPage.route('**/api/stock-quote?*', (route) => {
        queries.push([...new URL(route.request().url()).searchParams]);
        if (queries.length === 1) return route.fulfill({ status: 429, headers: { 'Retry-After': '30' } });
        return route.fulfill({ json: { c: 582.18, t: 1766599200 } });
      });

      await managedPage.goto(base + '/bsm_calculator.html');
      await managedPage.locator('.quote-lookup summary').click();
      assert.equal(await managedPage.getByLabel('Finnhub API key').isVisible(), false);
      assert.ok(await managedPage.getByText('Using the Finnhub key from this environment.').isVisible());
      const ticker = managedPage.getByLabel('US stock or ETF ticker');
      const getQuote = managedPage.getByRole('button', { name: 'Get quote' });
      await ticker.fill('SPY');
      await getQuote.click();
      const notice = managedPage.getByRole('alert');
      await notice.waitFor({ state: 'visible' });
      assert.match(await notice.innerText(), /quote limit was reached/);
      assert.ok(await getQuote.isDisabled());
      await managedPage.clock.fastForward(31_000);
      assert.equal(await notice.isVisible(), false);
      assert.equal(await getQuote.isDisabled(), false);
      await getQuote.click();
      await managedPage.waitForFunction(() => document.getElementById('stock').value === '582.18');

      for (const [route, stockId] of [
        ['/bsm_volatility.html', '#stock'],
        ['/bsm_chain_3.html', '#stock-price'],
        ['/bsm_interact.html', '#stock'],
      ]) {
        await managedPage.goto(base + route);
        assert.equal(await managedPage.locator(stockId).inputValue(), '582.18');
        assert.match(await managedPage.locator('.quote-lookup summary').innerText(), /SPY/);
        await managedPage.locator('.quote-lookup summary').click();
        assert.equal(await managedPage.getByLabel('US stock or ETF ticker').inputValue(), 'SPY');
        assert.match(await managedPage.locator('.quote-status').innerText(), /SPY last price .* as of/);
        if (route === '/bsm_volatility.html') {
          assert.equal(Number(await managedPage.getByLabel('Strike price ($)').inputValue()), 582);
          assert.ok(Math.abs(Number.parseFloat(await managedPage.locator('#volatility').innerText()) - 20) < 0.05);
        }

        if (route === '/bsm_chain_3.html') {
          assert.match(await managedPage.locator('#closest-strike').innerText(), /582\.00/);
          assert.equal(await managedPage.locator('#chain-feedback').isVisible(), false);
        }
        if (route === '/bsm_interact.html') {
          const slider = managedPage.getByRole('slider', { name: 'Stock price slider' });
          assert.equal(await slider.inputValue(), '582.18');
          await slider.press('End');
          assert.equal(await managedPage.locator('.quote-selected-symbol').isVisible(), false);
        }
      }

      await managedPage.goto(base + '/');
      assert.match(await managedPage.locator('#home-stock-quote').innerText(), /SPY last price/);
      await managedPage.getByRole('link', { name: 'Open Calculator' }).click();
      await managedPage.waitForURL('**/bsm_calculator.html', { waitUntil: 'load' });
      assert.equal(await managedPage.locator('#stock').inputValue(), '582.18');
      assert.match(await managedPage.locator('.quote-lookup summary').innerText(), /SPY/);
      assert.deepEqual(queries, [[['symbol', 'SPY']], [['symbol', 'SPY']]]);
    } finally {
      await managedPage.close();
    }
  });

  await t.test('all supported pages fit a narrow mobile viewport without external requests or errors', async () => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const [, path] of routes) {
      await open(path);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, path);
    }
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
  });
});
