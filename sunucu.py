"""Önbelleği kapalı yerel sunucu: tarayıcı her açılışta güncel dosyaları yükler."""
import http.server
import socketserver

PORT = 8091


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


NoCacheHandler.extensions_map[".js"] = "text/javascript"

with socketserver.ThreadingTCPServer(("127.0.0.1", PORT), NoCacheHandler) as httpd:
    print(f"Sunucu hazir: http://127.0.0.1:{PORT}")
    httpd.serve_forever()
