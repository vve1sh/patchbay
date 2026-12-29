"""Local test server: the site at /, the test folder at /test/. Nothing is kept by the browser."""
import http.server, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webmanifest': 'application/manifest+json'}
    def translate_path(s, p): p = p.split('?')[0]; return os.path.join(ROOT, *(('test', p[6:]) if p.startswith('/test/') else ('site', p.lstrip('/') or 'index.html')))
    def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(s, *a): pass
class S(http.server.ThreadingHTTPServer): request_queue_size = 128
S(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
