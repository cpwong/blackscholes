"""Serve the Options Workshop and its optional environment-backed quote endpoint."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


ROOT = Path(__file__).resolve().parent
PUBLIC_FILES = frozenset("""
index.html bsm_calculator.html bsm_volatility.html bsm_chain_3.html bsm_interact.html
blackscholes.js bsm_ui.js bsm_calculator.js bsm_volatility.js bsm_chain_3.js bsm_interact.js
stock-quote.js stock-quote-config.js workshop.js workshop-home.js
workshop.css bsm_chain_3.css bsm_interact.css
vendor/bootstrap-5.1.0/bootstrap.min.css vendor/bootstrap-5.1.0/LICENSE
""".split())
SYMBOL = re.compile(r"[A-Z][A-Z0-9]{0,9}(?:[.-][A-Z0-9]{1,2})?")
QUOTE_ROUTE = "/api/stock-quote"
FINNHUB = "https://finnhub.io/api/v1/quote"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # The key is for Finnhub only.
        return None


def request_quote(symbol, key):
    request = Request(
        FINNHUB + "?" + urlencode({"symbol": symbol}),
        headers={"X-Finnhub-Token": key, "Accept": "application/json"},
    )
    with build_opener(NoRedirect()).open(request, timeout=8) as response:
        data = json.loads(response.read(16_384))
    if not isinstance(data, dict):
        raise ValueError("Invalid Finnhub response")
    return {
        field: value
        for field in ("c", "t")
        if type(value := data.get(field)) in (int, float) and math.isfinite(value)
    }


class WorkshopHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/stock-quote-config.js":
            route = QUOTE_ROUTE.removeprefix("/") if self.server.finnhub_key else None
            module = f"export const quoteRoute = {json.dumps(route)};\n"
            self.send_bytes(200, "text/javascript; charset=utf-8", module.encode("utf-8"))
            return None

        if path == "/":
            self.path = "/index.html"
        elif path.removeprefix("/") not in PUBLIC_FILES:
            self.send_error(404)
            return None
        return super().send_head()

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path != QUOTE_ROUTE:
            super().do_GET()
            return

        if self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site"):
            self.send_json(403, {"error": "Open the workshop to request a quote."})
            return

        key = self.server.finnhub_key
        if not key:
            self.send_json(503, {"error": "The environment quote key is unavailable."})
            return

        try:
            params = parse_qs(url.query, max_num_fields=2)
        except ValueError:
            params = {}
        symbols = params.get("symbol", [])
        if params.keys() != {"symbol"} or len(symbols) != 1 or not SYMBOL.fullmatch(symbols[0]):
            self.send_json(400, {"error": "Enter a US stock or ETF ticker."})
            return

        try:
            quote = request_quote(symbols[0], key)
        except HTTPError as error:
            with error:
                if error.code == 429:
                    retry = error.headers.get("Retry-After", "")
                    retry = retry if len(retry) <= 80 and retry.isprintable() else ""
                    self.send_json(429, {"error": "Finnhub quote limit reached."}, retry)
                elif error.code in (401, 403):
                    self.send_json(error.code, {"error": "Finnhub rejected the environment key for this quote."})
                else:
                    self.send_json(502, {"error": "Finnhub could not return a quote."})
        except (TimeoutError, URLError, ValueError, OverflowError):
            self.send_json(502, {"error": "Finnhub is unavailable."})
        else:
            self.send_json(200, quote)

    def send_json(self, status, value, retry_after=""):
        body = json.dumps(value, allow_nan=False).encode("utf-8")
        self.send_bytes(status, "application/json; charset=utf-8", body, retry_after)

    def send_bytes(self, status, content_type, body, retry_after=""):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if retry_after:
            self.send_header("Retry-After", retry_after)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()

    with ThreadingHTTPServer((args.bind, args.port), WorkshopHandler) as server:
        server.finnhub_key = os.environ.get("FINNHUB_API_KEY", "").strip()
        print(f"Serving the workshop on {args.bind}:{server.server_port}", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
