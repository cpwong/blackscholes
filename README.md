# blackscholes

A browser-based Black–Scholes toolkit for the Pattern Trader Options Workshop.

## Run locally

From the repository root, serve the site with Python 3:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open `http://127.0.0.1:3000/` in a browser. The homepage links to the Calculator, Implied Volatility, Option Chain, and Simulator. These pages use browser-native JavaScript modules and locally served CSS. They require no package installation, build step, or market data feed.

The repository also contains earlier standalone experiments. The baseline covers the tools linked from the homepage.
