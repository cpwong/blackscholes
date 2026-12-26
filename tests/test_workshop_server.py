"""Verify the same-origin quote endpoint without sending a real key."""

from http.server import ThreadingHTTPServer
from io import BytesIO
import json
import threading
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen

from workshop_server import WorkshopHandler


class WorkshopServerTests(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), WorkshopHandler)
        self.server.finnhub_key = "test-key-stays-on-the-server"
        self.addCleanup(self.server.server_close)
        worker = threading.Thread(target=self.server.serve_forever, daemon=True)
        worker.start()
        self.addCleanup(worker.join)
        self.addCleanup(self.server.shutdown)
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def request(self, path, headers=None):
        try:
            response = urlopen(Request(self.base + path, headers=headers or {}), timeout=5)
        except HTTPError as error:
            response = error
        with response:
            return response.code, response.headers, response.read()

    def test_config_and_route_scope(self):
        status, headers, body = self.request("/stock-quote-config.js")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(body, b'export const quoteRoute = "api/stock-quote";\n')
        self.assertEqual(self.request("/.git/config")[0], 404)
        self.assertEqual(self.request("/workshop_server.py")[0], 404)
        self.assertEqual(self.request("/api/stock-quote?symbol=bad%20ticker")[0], 400)
        self.assertEqual(self.request("/api/stock-quote?symbol=SPY", {"Sec-Fetch-Site": "cross-site"})[0], 403)

        self.server.finnhub_key = ""
        self.assertEqual(self.request("/stock-quote-config.js")[2], b"export const quoteRoute = null;\n")
        self.assertEqual(self.request("/api/stock-quote?symbol=SPY")[0], 503)

    def test_quote_sends_the_key_to_finnhub_and_returns_only_quote_data(self):
        with patch("workshop_server.build_opener") as opener:
            opener.return_value.open.return_value.__enter__.return_value = BytesIO(
                b'{"c":582.18,"t":1766599200,"token":"test-key-stays-on-the-server"}'
            )
            status, _, body = self.request("/api/stock-quote?symbol=SPY")
            sent = opener.return_value.open.call_args.args[0]

        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), {"c": 582.18, "t": 1766599200})
        url = urlsplit(sent.full_url)
        self.assertEqual((url.scheme, url.hostname, url.path), ("https", "finnhub.io", "/api/v1/quote"))
        self.assertEqual(parse_qs(url.query), {"symbol": ["SPY"]})
        self.assertEqual(sent.get_header("X-finnhub-token"), self.server.finnhub_key)

    def test_rate_limit_forwards_retry_after_without_the_upstream_body(self):
        limit = HTTPError(
            "https://finnhub.io/api/v1/quote", 429, "Too Many Requests",
            {"Retry-After": "30"}, BytesIO(b"upstream response with private details"),
        )
        with patch("workshop_server.request_quote", side_effect=limit):
            status, headers, body = self.request("/api/stock-quote?symbol=SPY")

        self.assertEqual(status, 429)
        self.assertEqual(headers["Retry-After"], "30")
        self.assertEqual(json.loads(body), {"error": "Finnhub quote limit reached."})


if __name__ == "__main__":
    unittest.main()
