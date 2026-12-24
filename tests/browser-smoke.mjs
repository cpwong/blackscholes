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
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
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
    assert.equal(await text('#call-premium'), '$ 3.99');
    assert.equal(await text('#put-premium'), '$ 3.93');
    const stock = page.getByLabel('Stock price ($)');
    await stock.fill('110');
    assert.equal(await page.locator('#put-extrinsic').isVisible(), false);
    assert.equal(await page.getByLabel('Annual interest rate (%)').isVisible(), false);
    await page.getByText('Premium breakdown', { exact: true }).click();
    assert.equal(await text('#put-extrinsic'), '$ 0.92');
    await page.getByText('Greeks', { exact: true }).click();
    assert.ok(await page.locator('#call-delta').isVisible());
    await stock.fill('');
    assert.equal(await stock.getAttribute('aria-invalid'), 'true');
    assert.equal(await stock.getAttribute('aria-describedby'), 'stock-error');
    assert.ok(await page.locator('#stock-error').isVisible());
    assert.equal(await text('#call-premium'), '—');
    await stock.fill('110');
    assert.equal(await text('#call-premium'), '$ 10.99');
    assert.equal(await page.locator('#stock-error').isVisible(), false);
  });

  await t.test('the IV calculator clears outdated results and explains an impossible quote', async () => {
    await open('/bsm_volatility.html');
    const premium = page.getByLabel('Option premium ($)');
    const calculate = page.getByRole('button', { name: 'Calculate' });
    await premium.fill('3.99');
    assert.equal(await text('#volatility'), '—');
    await calculate.click();
    assert.ok(Math.abs(Number.parseFloat(await text('#volatility')) - 20) < 0.05);
    await premium.fill('1000');
    await calculate.click();
    assert.equal(await text('#volatility'), 'No solution');
    assert.match(await text('#iv-feedback'), /0–400%.*premium from \$/);
    await premium.fill('');
    await calculate.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'premium');
    assert.ok(await page.locator('#premium-error').isVisible());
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
    await page.getByLabel('Valuation date').fill('2026-03-01');
    await page.getByLabel('First expiration').fill('2026-02-28');
    await update.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'expiry-date');
    assert.ok(await page.locator('#expiry-date-error').isVisible());
  });

  await t.test('the Simulator syncs sliders and restores the chart after invalid input', async () => {
    await open('/bsm_interact.html');
    assert.equal(await text('#call'), '3.99');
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
    await page.waitForFunction(() => document.getElementById('call').textContent === '3.99');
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
