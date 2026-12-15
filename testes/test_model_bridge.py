from io import BytesIO
from http.server import ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json
import threading
from PIL import Image, ImageDraw
from desktop import Handler
im=Image.new("RGB",(224,224),"white")
ImageDraw.Draw(im).rectangle((12,20,102,174),fill="blue")
data=BytesIO();im.save(data,format="PNG")
server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
try:
    headers={"Origin":origin,"Content-Type":"application/octet-stream"}
    req=Request(origin+"/perceive",data=data.getvalue(),headers=headers,method="POST")
    with urlopen(req,timeout=90) as response:
        result=json.load(response)
    assert len(result["reference"]["mass"])==64
    assert max(result["reference"]["mass"])>0
    assert len(result["reference"]["hues"])==64
    assert result["provenance"]["sha256"]=="7cfc69bd1874d20b9dbecdab057f21aeac7b90c2f560bd0fb66af86c78024f62"
    try:
        urlopen(Request(origin+"/perceive",data=data.getvalue(),headers={**headers,"Origin":"https://invalid.example"},method="POST"),timeout=10)
        raise AssertionError("Cross-origin request accepted")
    except HTTPError as e:
        assert e.code==403
    print(json.dumps({"ok":True,"bridge":"loopback -> installed CAIN-Percepcao.exe -> ONNX","crossOriginBlocked":True,"provenance":result["provenance"]}))
finally:
    server.shutdown();server.server_close()
