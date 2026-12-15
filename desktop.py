"""Local launcher. The agent is isolated in the JavaScript world."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading
import webview

def main():
    root = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    server = ThreadingHTTPServer(("127.0.0.1", 8765), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        webview.create_window("CAIN — Autotelic", "http://127.0.0.1:8765/lab.html", width=1400, height=900, min_size=(850,600))
        webview.start(private_mode=False, storage_path=str(Path.home()/".cain-autotelic"))
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    main()
