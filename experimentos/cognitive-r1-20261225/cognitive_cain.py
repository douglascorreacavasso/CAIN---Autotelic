"""Candidate-only cognitive adapter for native CAIN Studio abstract geometry."""
import pathlib,json,hashlib,math,sqlite3,threading,subprocess,sys,importlib.util,time
import numpy as np
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False,ensure_ascii=False)
def digest(x):return hashlib.sha256(canon(x).encode()).hexdigest()
def sha(p):return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def require(ok,msg):
 if not ok:raise ValueError(msg)
class Factories:
 def __init__(self,root,db):
  self.root=pathlib.Path(root);self.db=db;self.manifest=json.loads((self.root/'manifest.json').read_bytes());self.rev=digest(self.manifest)
  require(self.rev=='cb92224c35e9826e7e1dcfdd786a24fbf6295ef5f63b4c767818cc0446bcca75','manifest')
  self.verify()
  def load(n,p,a={}):
   old={k:sys.modules.get(k) for k in a}
   try:
    sys.modules.update(a);spec=importlib.util.spec_from_file_location('cain_factory_'+n,self.root/p);m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m);return m
   finally:
    for k,v in old.items():
     if v is None:sys.modules.pop(k,None)
     else:sys.modules[k]=v
  mrc=load('mrc','receita/mrc.py');fab=load('fab','receita/fabrica.py',{'mrc':mrc})
  self.r31=load('r31','receita/receitas_v31.py',{'fabrica':fab});self.r32=load('r32','receita/receitas_v32.py',{'fabrica':fab,'receitas_v31':self.r31})
  self.r=load('rules','regras/mre.py');self.f=load('formula','formula/engine.py');self.m=load('meta','meta/evolucao.py');self.m.setup(db)
 def verify(self):
  for f in self.manifest:
   p=self.root/f['dest'];b=p.read_bytes();require(sha(p)==f['sha256'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==f['blob'],'factory pin')
 def rule(self,facts,action):
  R=self.r;rule=R.Regra('cain-cognitive-'+action,(tuple((k,True) for k in sorted(facts)),),'permitir:'+action,1,'validado');m=R.MotorRegras();m.autorizar(rule);obs=[R.Observacao(k,v,'cain-typed') for k,v in facts.items()];states={k:R.valor_fato(obs,k).value for k in facts}
  require(m.decidir([rule],obs,action)=='permitido' and all(v=='verdadeiro' for v in states.values()),'rule rejected')
  return {'states':states,'signature':rule.assinatura()}
 def plan(self,q):
  m=self.m.choose_recipe(limited=True)['escolhida'];require(self.m.validate(m['passos'])[0],'meta')
  r=self.rule({'typed':True,'abstract_geometry':True,'bounded':True},'proposal')
  clearance=float(self.f.compile_expr('2*r+gap',['r','gap'])([[q['radius'],q['gap']]])[0])
  require(abs(clearance-(2*q['radius']+q['gap']))<1e-10,'formula')
  steps=['validate-input','create-native-world','compose-variants','independent-clearance','select-goal']
  g=self.r32.grafo_receita({'nos':steps,'arestas':[[a,b] for a,b in zip(steps,steps[1:])]});require(g['ordem']==steps,'recipe')
  return {'meta':m,'rules':r,'formula':{'min_center_distance':clearance},'recipe':g,'revision':self.rev}
 def final(self,p,result):
  require(p['revision']==self.rev and self.m.validate(p['meta']['passos'])[0],'meta revision')
  conform=self.r31.conformidade({'variantes':[p['recipe']['ordem']],'observado':result['trace']})
  require(conform['conforme'],'conformity');r=self.rule({'native_valid':result['verified'],'independent_oracle':True},'graph')
  return {'conformity':conform,'rule':r,'result_digest':digest(result)}

def validate(q):
 require(type(q) is dict and set(q)=={'seed','shapes','radius','gap','goal'},'schema')
 require(type(q['seed']) is int and 1<=q['seed']<=2**32-1,'seed')
 require(type(q['shapes']) is list and 2<=len(q['shapes'])<=8 and all(k in ('cube','sphere','ring','pyramid') for k in q['shapes']),'abstract shapes')
 require(type(q['radius']) in (int,float) and math.isfinite(q['radius']) and .2<=q['radius']<=.6,'radius')
 require(type(q['gap']) in (int,float) and math.isfinite(q['gap']) and .1<=q['gap']<=1,'gap')
 require(q['goal'] in ('compact','spread'),'goal')

def oracle(q,raw):
 # Independent Python geometry check; no CAIN collision implementation imported.
 def verify(v):
  a=v['objects'];n=len(q['shapes'])
  if len(a)!=n or [o['kind'] for o in a]!=q['shapes'] or any(abs(o['r']-q['radius'])>1e-10 for o in a):return None
  if len({o['id'] for o in a})!=n or any(any(abs(o[k])+o['r']>5+1e-9 for k in 'xyz') for o in a):return None
  ds=[math.dist([a[i][k] for k in 'xyz'],[a[j][k] for k in 'xyz']) for i in range(n) for j in range(i+1,n)]
  if min(ds)<2*q['radius']+q['gap']-1e-9:return None
  return sum(ds)/len(ds)
 scores=[]
 for v in raw['variants']:
  value=verify(v)
  require(v['valid']==(value is not None),'native/oracle disagreement')
  if value is not None:
   require(abs(value-v['score'])<1e-9 and all(t['ok'] and t['check'] for t in v['trace']),'native proof')
   scores.append((value,v['pattern']))
 require(scores,'no valid layout')
 scores.sort(key=lambda x:((x[0] if q['goal']=='compact' else -x[0]),x[1]))
 require(raw['selected']['pattern']==scores[0][1] and abs(raw['selected']['score']-scores[0][0])<1e-9,'selection')
 return {'verified':True,'selected':raw['selected'],'variants':raw['variants'],'trace':['validate-input','create-native-world','compose-variants','independent-clearance','select-goal'],'neural':raw['neural']}

class Cognitive:
 def __init__(self,root,db,node=r'C:\Program Files\nodejs\node.exe'):
  self.root=pathlib.Path(root);self.node=node;self.db=sqlite3.connect(db,check_same_thread=False);self.lock=threading.RLock()
  self.db.execute('pragma journal_mode=WAL');self.db.execute('pragma synchronous=FULL')
  self.f=Factories(self.root/'factory-sources',self.db)
  self.worker=self.root/'programa/motores/cognitive_worker.cjs'
  self.pins={str(p):sha(p) for p in [pathlib.Path(__file__),self.worker,self.worker.parent/'core.js',self.worker.parent/'laboratory.js']}
  require(self.pins[str(self.worker.parent/'core.js')]=='33627c13ffb32da1a88d4ab6271268910c0338894d38ebc02da5cf2a4ae71a73' and self.pins[str(self.worker.parent/'laboratory.js')]=='eb488366866eebba1969a01944adedaac1341d4977123b57d0a5e161c351888c','native pin')
  self.revision=digest([self.f.rev,list(self.pins.values())])
  self.db.executescript('''create table if not exists jobs(id text primary key,request text,key text,state text,result text);create table if not exists memory(key text primary key,receipt text,sha text,revision text,x real,y real,z real,weight real,goal text);create table if not exists links(src text,dst text,kind text,primary key(src,dst,kind));create table if not exists events(id integer primary key,task text,stage text);create index if not exists spatial on memory(revision,goal,x);''')
 def current(self):
  self.f.verify();require(all(sha(p)==v for p,v in self.pins.items()),'source pin changed')
 def native(self,q):
  validate(q);a=subprocess.run([self.node,str(self.worker)],input=canon(q),text=True,capture_output=True,timeout=10,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));require(a.returncode==0,'worker failed');return oracle(q,json.loads(a.stdout))
 def key(self,q):return digest([self.revision,q])
 def event(self,id,stage):self.db.execute('insert into events(task,stage) values(?,?)',(id,stage))
 def submit(self,id,q):
  validate(q);require(type(id) is str and 1<=len(id)<=60 and all(c.isalnum() or c in '-_' for c in id),'id');k=self.key(q)
  with self.lock,self.db:
   old=self.db.execute('select request,key,state from jobs where id=?',(id,)).fetchone()
   if old:require(old[:2]==(canon(q),k),'id conflict');return {'state':old[2]}
   self.db.execute("insert into jobs values(?,?,?,'queued',null)",(id,canon(q),k));self.event(id,'queued');return {'state':'queued'}
 def pulse(self):
  with self.lock,self.db:
   row=self.db.execute("select id,request,key from jobs where state='queued' order by rowid limit 1").fetchone()
   if not row:return {'state':'idle'}
   id,raw,k=row;q=json.loads(raw);self.db.execute('savepoint work')
   try:
    self.current();validate(q);require(k==self.key(q),'stale')
    old=self.db.execute('select receipt,sha,revision from memory where key=?',(k,)).fetchone()
    if old:
     result=json.loads(old[0]);require(old[2]==self.revision and digest(result)==old[1],'receipt corrupt');self.event(id,'shortcut');reuse=True
    else:
     p=self.f.plan(q);self.event(id,'preflight');result=self.native(q);result['factory_final']=self.f.final(p,result);result['factory_preflight']=p
     x,y,z=len(q['shapes'])/8,q['radius']/.6,q['gap'];weight=len([v for v in result['variants'] if v['valid']])/4
     near=self.db.execute('select key,x,y,z,weight from memory where revision=? and goal=? and x between ? and ?',(self.revision,q['goal'],x-.25,x+.25)).fetchall()
     ranks=sorted(((a-x)**2+(b-y)**2+(c-z)**2+.05*(1-w),key) for key,a,b,c,w in near);result['retrieval']={'advisory':True,'visited':len(near),'nearest':ranks[0][1] if ranks else None}
     h=digest(result);self.db.execute('insert into memory values(?,?,?,?,?,?,?,?,?)',(k,canon(result),h,self.revision,x,y,z,weight,q['goal']))
     self.db.execute('insert into links values(?,?,?)',(digest(q),k,'verified_direct'))
     if ranks:self.db.execute('insert into links values(?,?,?)',(ranks[0][1],k,'similar_advisory'))
     self.f.m.assertion(self.db,k,'native_abstract_geometry_verified',True,time.time(),None,h);self.event(id,'verified');reuse=False
    out={'state':'verified','reused':reuse,'id':id,'result':result};self.db.execute("update jobs set state='verified',result=? where id=?",(canon(out),id));self.db.execute('release work');return out
   except (ValueError,KeyError,TypeError) as e:
    self.db.execute('rollback to work');self.db.execute('release work');self.db.execute("update jobs set state='rejected' where id=?",(id,));self.f.m.reflect(self.db,'receita','cain-geometry',{'key':k,'reason':str(e)});self.event(id,'negative');return {'state':'rejected','reason':str(e)}
 def status(self):
  return {'revision':self.revision,'jobs':dict(self.db.execute('select state,count(*) from jobs group by state')),'nodes':self.db.execute('select count(*) from memory').fetchone()[0],'edges':self.db.execute('select count(*) from links').fetchone()[0],'events':dict(self.db.execute('select stage,count(*) from events group by stage')),'neural':'Alpha14 original API preserved; no raw trained checkpoint recovered; not newly trained or activated'}
