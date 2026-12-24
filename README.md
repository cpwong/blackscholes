# blackscholes

A browser-based Black–Scholes toolkit for the Pattern Trader Options Workshop.

## Run locally

From the repository root, serve the site with Python 3:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open `http://127.0.0.1:3000/` in a browser. The homepage links to the Calculator, Implied Volatility, Option Chain, and Simulator. These pages use browser-native JavaScript modules and locally served CSS. They require no package installation, build step, or market data feed.

## Supported pages

The [homepage](index.html) and its four tools are the supported site:

| Tool | Page |
| --- | --- |
| Calculator | [bsm_calculator.html](bsm_calculator.html) |
| Implied Volatility | [bsm_volatility.html](bsm_volatility.html) |
| Option Chain | [bsm_chain_3.html](bsm_chain_3.html) |
| Simulator | [bsm_interact.html](bsm_interact.html) |

### Archived experiments

- [blackscholes.html](blackscholes.html) is an early option chain that depends on missing local assets and old chart and table scripts.
- [bsm_chain_2.html](bsm_chain_2.html) is a trading game prototype that depends on a legacy Google Sheets feed.
- [bsm_portfolio.html](bsm_portfolio.html) is a portfolio prototype that depends on a legacy Yahoo quote API.

The archived pages keep their original URLs and link to the current tools.

## Run pricing tests

With Node.js 22 or later, run the tests from the repository root:

```sh
node --test tests/blackscholes.test.mjs
```

The pricing functions take time in years and annual rates and volatility as fractions. They return theta per day and vega per percentage point of volatility. The browser tools convert the displayed days and percentages before calling the model.

## Run browser smoke tests

With Python 3 and Node.js 22 or later, install the browser test dependency and Chromium:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

If Chromium is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable path and skip the browser download. The tests start a local static server on a free port and check navigation, keyboard access, and the four tools on desktop and mobile. They block external requests so the tests verify the supported pages can run on local assets alone.
