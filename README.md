# blackscholes

A browser-based Black–Scholes toolkit for the Pattern Trader Options Workshop.

## Run locally

From the repository root, serve the site with Python 3:

```sh
python3 workshop_server.py
```

Open `http://127.0.0.1:3000/` in a browser. The homepage links to the Calculator, Implied Volatility, Option Chain, and Simulator. These pages use browser-native JavaScript modules and locally served CSS. Manual pricing requires no package installation, build step, or market data feed.

## Look up a stock price

In any pricing tool, open **Look up a ticker** and enter a US stock or ETF symbol such as `AAPL` or `SPY`. With a Cloud HTTP Secret targeting `FINNHUB_API_KEY` and scoped to `finnhub.io`, the app sends only the ticker to its own server's `/api/stock-quote` endpoint. The server validates the symbol, requests the quote from Finnhub with the saved key, and returns the last price and timestamp. Restart the server after a secret setting changes.

The server binds to `127.0.0.1` by default. Use a non-loopback bind only behind an authenticated preview when an environment key is configured. On static hosting, including GitHub Pages, enter your [Finnhub API key](https://finnhub.io/register) in the lookup panel. A working browser key is remembered for the tab and can be cleared with **Forget key**.

The tool fills the stock price rounded to cents and displays the quote time in US Eastern time. The last successful ticker and quote carry over to the other pricing tools and the homepage in the same tab without another API request. Editing a stock price manually affects only that tool. When Finnhub rate-limits requests, the panel shows when you can retry. Manual pricing stays available.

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

## Run quote handler tests

```sh
python3 -B -m unittest discover -s tests -p 'test_workshop_server.py'
```

## Run browser smoke tests

With Python 3 and Node.js 22 or later, install the browser test dependency and Chromium:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

If Chromium is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable path and skip the browser download. The tests start a local static server on a free port and check navigation, keyboard access, and the four tools on desktop and mobile. They block external requests and use controlled Finnhub responses to test the optional quote lookup.
