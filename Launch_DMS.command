#!/bin/bash
# Double-click on macOS; no administrator privileges or package installs.
set -u
cd -- "$(dirname -- "$0")" || exit 1
if [ ! -f DMS.html ]; then
  echo "DMS.html is missing. Extract the entire project ZIP first."
  exit 1
fi
PYTHON="$(command -v python3 || true)"
if [ -z "$PYTHON" ]; then
  echo "Python 3 is unavailable. Ask your administrator for an approved runtime."
  exit 1
fi
if [ "$PYTHON" = /usr/bin/python3 ] && [ "$(uname -s)" = Darwin ] && ! /usr/bin/xcode-select -p >/dev/null 2>&1; then
  echo "Python 3 requires an approved developer runtime on this Mac. No installation was started."
  exit 1
fi
exec "$PYTHON" - "$PWD/DMS.html" "${1:-}" <<'PY'
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.request import urlopen
from urllib.error import HTTPError
import subprocess
import sys

page = Path(sys.argv[1]).read_bytes()

class Handler(BaseHTTPRequestHandler):
    def send_page(self, body):
        if self.path not in ("/", "/DMS.html"):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(page)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if body:
            self.wfile.write(page)
    def do_GET(self):
        self.send_page(True)
    def do_HEAD(self):
        self.send_page(False)

with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
    url = f"http://127.0.0.1:{server.server_port}/DMS.html"
    if sys.argv[2] == "--check":
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            with urlopen(url, timeout=5) as response:
                assert response.read() == page
                assert response.headers["Content-Type"] == "text/html; charset=utf-8"
            try:
                urlopen(url + "/../README.md", timeout=5)
                raise AssertionError("Unexpected access to other files")
            except HTTPError as exc:
                assert exc.code == 404
            print("PASS: loopback delivery, exact HTML and restricted route")
        finally:
            server.shutdown()
            worker.join()
    else:
        print(f"DMS menu: {url}\nKeep this window open during the test. Stop with Ctrl+C.", flush=True)
        try:
            result = subprocess.run(["/usr/bin/open", url], check=False)
            if result.returncode:
                print("Browser did not open. Open the displayed address manually.", flush=True)
        except OSError:
            print("Open the displayed address manually in your browser.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
PY
