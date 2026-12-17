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
from urllib.parse import urlsplit
import subprocess
import sys

root = Path(sys.argv[1]).parent
page = Path(sys.argv[1]).read_bytes()
routes = {"/": ("DMS.html", "text/html; charset=utf-8"), "/DMS.html": ("DMS.html", "text/html; charset=utf-8"),
          "/Simulator.html": ("Simulator.html", "text/html; charset=utf-8")}
for name in ("core.js", "simulator_core.js", "simulator_supervision.js", "simulator_vehicle.js", "simulator_ui.js"):
    routes["/src/" + name] = ("src/" + name, "application/javascript; charset=utf-8")

class Handler(BaseHTTPRequestHandler):
    def send_page(self, body):
        entry = routes.get(urlsplit(self.path).path)
        if entry is None or not (root / entry[0]).is_file():
            self.send_error(404)
            return
        data = (root / entry[0]).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", entry[1])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if body:
            self.wfile.write(data)
    def do_GET(self):
        self.send_page(True)
    def do_HEAD(self):
        self.send_page(False)

with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
    origin = f"http://127.0.0.1:{server.server_port}"
    url = origin + ("/Simulator.html" if sys.argv[2] == "--simulator" else "/DMS.html")
    if sys.argv[2] == "--check":
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            with urlopen(url, timeout=5) as response:
                assert response.read() == page
                assert response.headers["Content-Type"] == "text/html; charset=utf-8"
            for path, (name, mime) in routes.items():
                with urlopen(origin + path, timeout=5) as response:
                    assert response.read() == (root / name).read_bytes()
                    assert response.headers["Content-Type"] == mime
            with urlopen(origin + "/DMS.html?simulator=1", timeout=5) as response:
                assert response.read() == page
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
