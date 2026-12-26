"""Isolated opt-in CAIN Studio research archive; original default untouched."""
import pathlib,sys,json,sqlite3,hashlib,threading,subprocess
from http.server import ThreadingHTTPServer
from desktop import Handler as NativeHandler
D=pathlib.Path(__file__).resolve().parent.parent.parent
M=D/'programa/motores'
NODE=r'C:\Program Files\nodejs\node.exe'
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)
def digest(x):return hashlib.sha256(canon(x).encode()).hexdigest()
def filehash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={p.name:filehash(p) for p in [M/'core.js',M/'laboratory.js',M/'qd_native_persist.cjs',M/'qd_cli.cjs']}
assert pins['core.js']=='33627c13ffb32da1a88d4ab6271268910c0338894d38ebc02da5cf2a4ae71a73'
assert pins['laboratory.js']=='eb488366866eebba1969a01944adedaac1341d4977123b57d0a5e161c351888c'
revision=digest(pins)
db=sqlite3.connect(D/'qd-research.sqlite',check_same_thread=False);db.execute('pragma journal_mode=WAL');db.execute('pragma synchronous=FULL')
db.executescript('create table if not exists runs(key text primary key, request text, revision text, receipt text, hash text);create table if not exists research(run text,cell text,body text,primary key(run,cell));create table if not exists candidates(run text,cell text,body text,primary key(run,cell));')
lock=threading.Lock()
def require(ok,msg):
 if not ok:raise ValueError(msg)
def run(q):
 require(type(q) is dict and set(q)=={'goal','seed','algorithm','experimental_inverse','confirmed'},'request')
 require(q['goal'] in ('compact','balanced','spread') and type(q['seed']) is int and 1<=q['seed']<=2**32-1 and q['confirmed'] is True,'typed request')
 require(q['algorithm'] in ('M','H') and type(q['experimental_inverse']) is bool and (q['algorithm']=='H')==q['experimental_inverse'],'inverse requires explicit opt-in')
 require(all(filehash(M/k)==v for k,v in pins.items()),'source revision changed')
 request={'goal':q['goal'],'seed':q['seed'],'arm':q['algorithm'],'budget':192,'experimentalInverse':q['experimental_inverse']}
 key=digest([revision,request])
 with lock,db:
  prior=db.execute('select receipt,hash,revision from runs where key=?',(key,)).fetchone()
  if prior:
   receipt=json.loads(prior[0]);require(prior[2]==revision and digest(receipt)==prior[1],'receipt corruption');return receipt|{'reused':True}
  p=subprocess.run([NODE,str(M/'qd_cli.cjs')],input=canon(request),text=True,capture_output=True,timeout=8,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));require(p.returncode==0,'native worker failed');r=json.loads(p.stdout)
  require(r['budget']==192 and r['arm']==q['algorithm'] and r['goal']==q['goal'] and r['seed']==q['seed'],'native receipt')
  require(len(r['archive'])==r['coverage'] and len(r['libraryCandidates'])==r['library'],'archive evidence')
  require(all(v['complete'] and v['utility']>=.7 and len(v['genotype'])==8 and len(v['objects'])==4 and all(v['trace']) for v in r['libraryCandidates']),'inadmissible candidate')
  receipt={'revision':revision,'request':request,'result':r,'automatic_promotion':False,'review_required':True,'native_default_unchanged':True,'experimental_rejected_quality':True}
  db.execute('insert into runs values(?,?,?,?,?)',(key,canon(request),revision,canon(receipt),digest(receipt)))
  db.executemany('insert into research values(?,?,?)',[(key,x['cell'],canon(x)) for x in r['archive']])
  db.executemany('insert into candidates values(?,?,?)',[(key,x['cell'],canon(x)) for x in r['libraryCandidates']])
  return receipt|{'reused':False}
def status():
 with lock:return {'revision':revision,'runs':db.execute('select count(*) from runs').fetchone()[0],'research_niches':db.execute('select count(*) from research').fetchone()[0],'candidate_niches':db.execute('select count(*) from candidates').fetchone()[0],'inverse_default':False,'production_active':False,'research_only':True}
class Handler(NativeHandler):
 def local(self):return self.headers.get('Host')==f'127.0.0.1:{self.server.server_port}'
 def send(self,status,data):
  b=json.dumps(data).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def do_GET(self):
  if not self.local():return self.send_error(403)
  if self.path=='/qd/status':return self.send(200,status())
  if self.path=='/qd.html':
   b=(D/'programa/interface/qd.html').read_bytes();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  super().do_GET()
 def do_POST(self):
  if not self.local() or self.headers.get('Origin')!=f'http://127.0.0.1:{self.server.server_port}' or self.path!='/qd/run':return self.send(403,{'error':'local research only'})
  try:
   n=int(self.headers.get('Content-Length','0'));require(0<n<1000,'bounded');return self.send(200,run(json.loads(self.rfile.read(n))))
  except (ValueError,KeyError,TypeError) as e:return self.send(422,{'error':str(e)[:120]})
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);u=f'http://127.0.0.1:{server.server_port}'
t=threading.Thread(target=server.serve_forever,daemon=True);t.start();print(u,flush=True)
try:
 if '--gui' in sys.argv:
  import webview
  webview.create_window('CAIN Studio QD — pesquisa candidata',u+'/qd.html',width=1200,height=850)
  webview.start(private_mode=True,storage_path=str(D/'qd-profile'))
 else:sys.stdin.readline()
finally:server.shutdown();server.server_close();t.join(3);db.close()
