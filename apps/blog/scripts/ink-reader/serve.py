"""Serve just the reader routes over an optional, unmodified Next export."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

folder = Path(__file__).resolve().parent
base = folder / 'site'
blog = Path(os.environ.get('BLOG_DIR', folder.parent.parent)).resolve()
root = blog / 'out' if (blog / 'out').is_dir() else base


class Page(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def send_head(self):
        # The existing Next shell fetches index.txt during client navigation.
        # No Flight data is available for a static reader. A non-Flight response
        # asks Next to navigate normally, without preloading an entire article.
        path = Path(super().translate_path(self.path)).relative_to(root)
        reader = path.parts[:1] == ('essays',) or path.parts[:2] == ('zh', 'essays')
        if reader and path.name == 'index.txt':
            if (base / path.with_suffix('.html')).is_file():
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', '0')
                self.end_headers()
                return None
        return super().send_head()

    def translate_path(self, path):
        default = Path(super().translate_path(path))
        preview = base / default.relative_to(root)
        if preview.is_file() or (preview / 'index.html').is_file():
            return str(preview)
        return str(default)

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Robots-Tag', 'noindex, nofollow')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        super().end_headers()


if __name__ == '__main__':
    port = int(os.environ.get('INK_PORT', 4389))
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(('127.0.0.1', port), partial(Page, directory=str(root))) as server:
        print('http://127.0.0.1:%s/zh/essays/' % port, flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
