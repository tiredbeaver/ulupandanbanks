#!/usr/bin/env python3
"""Optional localhost-only static server. Python 3 standard library only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

root = Path(__file__).resolve().parent
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
server = None
for port in range(8000, 8010):
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), handler)
        break
    except OSError:
        continue
if server is None:
    raise SystemExit("No free local port between 8000 and 8009. Close another server and retry.")
url = f"http://127.0.0.1:{server.server_address[1]}/"
print(f"Serving {root}\nOpen {url}\nPress Ctrl+C to stop. This server is local to your computer.")
try:
    webbrowser.open(url)
except Exception:
    pass
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nServer stopped.")
finally:
    server.server_close()
