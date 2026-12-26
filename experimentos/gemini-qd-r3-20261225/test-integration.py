import pathlib,sys,subprocess,json,urllib.request,urllib.error,sqlite3,time
D=pathlib.Path(__file__).resolve().parent
def launch():
 p=subprocess.Popen([sys.executable,'-B',str(D/'programa/desktop/entry_qd.py')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=open(D/'integration-server.log','a'),text=True)
 u=p.stdout.readline().strip();assert u.startswith('http://127.0.0.1:'),u;return p,u
def stop(p):
 p.stdin.write('\n');p.stdin.flush();p.wait(timeout=15);assert p.returncode==0
def req(u,path,q=None,origin=True):
 r=urllib.request.Request(u+path,data=json.dumps(q).encode() if q is not None else None,headers={'Content-Type':'application/json',**({'Origin':u} if origin else {})})
 try:
  with urllib.request.urlopen(r,timeout=15) as f:return f.status,json.loads(f.read())
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
q={'goal':'compact','seed':74001,'algorithm':'M','experimental_inverse':False,'confirmed':True}
p,u=launch();n=0
try:
 s,b=req(u,'/qd/run',q);assert s==200,(s,b)
 assert b['result']['budget']==192 and b['result']['inverseAttempts']==0 and not b['automatic_promotion'] and b['review_required'];n+=4
 assert all(x['complete'] and x['utility']>=.7 and len(x['genotype'])==8 for x in b['result']['libraryCandidates']);n+=1
 assert any(x['utility']<.7 for x in b['result']['archive']);n+=1
 s,c=req(u,'/qd/run',q);assert c['reused'] and {k:v for k,v in c.items() if k!='reused'}=={k:v for k,v in b.items() if k!='reused'};n+=2
 for bad in [q|{'algorithm':'H'},q|{'confirmed':False},q|{'goal':'nonsense'}]:assert req(u,'/qd/run',bad)[0]==422;n+=1
 assert req(u,'/qd/run',q,False)[0]==403;n+=1
 for path in ['/qd.html','/lab.html','/core.js','/laboratory.js']:
  with urllib.request.urlopen(u+path) as f:assert f.status==200 and len(f.read())>100;n+=1
finally:stop(p)
p,u=launch()
try:
 s,c=req(u,'/qd/run',q);assert c['reused'] and {k:v for k,v in c.items() if k!='reused'}=={k:v for k,v in b.items() if k!='reused'};n+=2
 q2=q|{'goal':'balanced','seed':74007,'algorithm':'H','experimental_inverse':True}
 s,d=req(u,'/qd/run',q2);assert s==200 and d['experimental_rejected_quality'] and not d['automatic_promotion'];n+=3
 _,stat=req(u,'/qd/status');assert stat['runs']==2 and not stat['inverse_default'] and stat['research_niches']==b['result']['coverage']+d['result']['coverage'] and stat['candidate_niches']==b['result']['library']+d['result']['library'];n+=4
finally:stop(p)
db=sqlite3.connect(D/'qd-research.sqlite');assert db.execute('pragma integrity_check').fetchone()[0]=='ok';n+=1
report={'checks':n,'native_handler':True,'restart_exact':True,'fresh_integration_only_not_holdout':True,'status':stat,'M':{k:b['result'][k] for k in ['coverage','library','valid','best','inverseAttempts']},'H':{k:d['result'][k] for k in ['coverage','library','valid','best','inverseAttempts']},'production_promoted':False}
(D/'integration-proof.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
