"""Önbelleği kapalı yerel sunucu: tarayıcı her açılışta güncel dosyaları yükler."""
import errno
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

try:
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), NoCacheHandler)
except OSError as hata:
    if getattr(hata, "winerror", None) != 10048 and hata.errno != errno.EADDRINUSE:
        raise
    print(f"{PORT} portu zaten kullaniliyor; oyun buyuk olasilikla baska bir pencerede acik.")
    print(f"Tarayicida su adresi acin: http://127.0.0.1:{PORT}")
    raise SystemExit(0)

with httpd:
    print(f"Sunucu hazir: http://127.0.0.1:{PORT}")
    httpd.serve_forever()
