"""CAIN Autotelic V0.1.2 - local desktop launcher and executable self-test."""
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.request import urlopen
import hashlib
import json
import os
import sys
import threading
import traceback

ROOT = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
ASSETS = {"lab.html", "style.css", "app.js", "core.js"}
DATA = Path.home() / ".cain-autotelic"
URL = "http://127.0.0.1:8765/lab.html"

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path.split("?", 1)[0].lstrip("/")
        if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}" or name not in ASSETS:
            self.send_error(404)
            return
        try:
            data = (ROOT / name).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", {"lab.html": "text/html; charset=utf-8", "style.css": "text/css; charset=utf-8", "app.js": "application/javascript; charset=utf-8", "core.js": "application/javascript; charset=utf-8"}[name])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *args):
        pass

def main():
    DATA.mkdir(parents=True, exist_ok=True)
    for name in ASSETS:
        if not (ROOT / name).is_file():
            raise RuntimeError("Arquivo ausente: " + name)
    test = "--self-test" in sys.argv
    gui_test = "--gui-test" in sys.argv
    # Keep the established origin for localStorage; do not silently change ports.
    server = ThreadingHTTPServer(("127.0.0.1", 0 if test else 8765), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        if test:
            hashes = {}
            for name in sorted(ASSETS):
                with urlopen(f"http://127.0.0.1:{server.server_port}/{name}", timeout=5) as response:
                    body = response.read()
                    if body != (ROOT / name).read_bytes():
                        raise RuntimeError("Falha na verificação: " + name)
                    hashes[name] = hashlib.sha256(body).hexdigest()
            import webview
            (DATA / "self-test.json").write_text(json.dumps({"ok": True, "files": hashes}), encoding="utf-8")
            return
        import webview
        webview.settings["ALLOW_DOWNLOADS"] = True
        window = webview.create_window("CAIN — Autotelic", URL, width=1400, height=900, min_size=(850,600))
        errors = []
        def verify():
            try:
                if not window.events.loaded.wait(30):
                    raise RuntimeError("Timeout da interface")
                result = window.evaluate_js("""(() => {
                  if (!window.Autotelic || !document.getElementById('step')) throw Error('interface incompleta');
                  const initial = Autotelic.state(17);
                  for(let i=0;i<50;i++) Autotelic.tick(initial);
                  if(!Autotelic.check(initial)) throw Error('geometria inválida');
                  document.getElementById('step').click();
                  return {ok:true,cycle:initial.cycle,objects:initial.objects.length};
                })()""")
                if not result or not result.get("ok"):
                    raise RuntimeError("Teste JS sem confirmação")
                (DATA / "gui-test.json").write_text(json.dumps(result), encoding="utf-8")
            except Exception as exc:
                errors.append(str(exc))
            finally:
                window.destroy()
        options = {"private_mode": False, "storage_path": str(DATA)}
        if sys.platform == "win32":
            options["gui"] = "edgechromium"
        if gui_test:
            options["storage_path"] = str(DATA / "test-profile")
            webview.start(verify, **options)
            if errors:
                raise RuntimeError("; ".join(errors))
        else:
            webview.start(**options)
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    try:
        main()
    except Exception:
        message = traceback.format_exc()
        DATA.mkdir(parents=True, exist_ok=True)
        (DATA / "erro-inicializacao.txt").write_text(message, encoding="utf-8")
        if sys.platform == "win32" and not any(x in sys.argv for x in ("--self-test", "--gui-test")):
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, "Falha ao iniciar CAIN. Consulte " + str(DATA / "erro-inicializacao.txt"), "CAIN — Autotelic", 16)
        sys.exit(1)
