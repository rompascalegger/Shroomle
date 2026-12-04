# Lokaler Entwicklungsserver für Shroomle (aus Cardle übernommen, ohne Werkstatt).
# Kein Cache, damit geänderte JS-Module sofort geladen werden.
# Aufruf: python tools/serve.py [port]   (nur lokal erreichbar, 127.0.0.1)
import http.server
import os
import sys

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WURZEL, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8150
    print(f'Shroomle läuft auf http://localhost:{port}')
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
