import json,pathlib,math,hashlib
from functools import cmp_to_key
D=pathlib.Path('.')
def score(e,b):
 n=e['native']; gain=e['cross']-b['cross']; cr=n['transmission'] and e['cross']>=.035 and gain>=.02
 support=n['support'] and n['payload']>=2
 return (int(e['valid']),int(support and cr),int(support),int(cr),-max(n['loadDrop']/.25,n['loadStrain']/.15),gain)
def cmp(x,y,base):
 for a,b in zip(score(x['evidence'],base),score(y['evidence'],base)):
  if abs(a-b)>1e-12:return -1 if a>b else 1
 return 0
out={}
for mode,expected in [('dev',16),('holdout',64)]:
 fs=sorted(D.glob('SEED-'+mode+'-*.json')); data=[json.loads(f.read_text()) for f in fs]
 rows=[r for s in data for r in s['rows']]; assert len(rows)==expected
 good=[r for r in rows if 'abstain' not in r]
 assumptions=json.loads((D/f'SUMARIO-{mode}.json').read_text())['totals']
 for r in good:
  q=r['baseRig']; ids={n['id']:n for n in q['nodes']}; p=set(r['passive']); m=set(ids)-p
  assert len(q['nodes'])<=12 and len(q['edges'])<=22
  assert len({n['id'] for n in q['nodes']})==len(q['nodes'])
  assert p and m and not p&m and set(r['receiver'])<=p and all(not ids[x]['pin'] for x in r['receiver'])
  assert all((e['a'] in p)==(e['b'] in p) for e in q['edges'])
  assert not any(e['motor']>0 for e in q['edges'] if e['a'] in p)
  assert any(e['motor']>0 for e in q['edges'] if e['a'] in m)
  k=r['search']['budget']; sh=r['search']['shared']; assert r['search']['actualNominal']==sh+3*(k-sh)
  assert r['B']['trace'][:sh]==r['H']['trace'][:sh]==r['F']['trace'][:sh]
  for arm in ['B','H','F']:
   a=r[arm]; tr=a['trace']; assert len(tr)==k==a['budget']==min(6,r['pool'])
   assert len(set(t['o']['k'] for t in tr))==len(tr)
   for i,t in enumerate(tr):
    bs=t['o']['bridges']; assert len(bs)==2 and len({x[0] for x in bs})==len({x[1] for x in bs})==2
    for x,y in bs:
     assert x in p and y in m
     d=math.dist([ids[x][k] for k in 'xyz'],[ids[y][k] for k in 'xyz'])
     assert .8*r['length']-1e-10<=d<=1.2*r['length']+1e-10
    assert t['o']['k']=='|'.join(sorted(f'{x}:{y}' for x,y in bs))
    if t['origin']=='feedback-neighbor':
     best=sorted(tr[:i],key=cmp_to_key(lambda x,y:cmp(x,y,r['base'][0])))[0]
     assert set(best['o']['k'].split('|'))&set(t['o']['k'].split('|'))
   winner=sorted(tr,key=cmp_to_key(lambda x,y:cmp(x,y,r['base'][0])))[0]
   assert winner['o']==a['winner']['o'] and winner['evidence']==a['winner']['evidence']==a['end'][0]
   assert len(a['end'])==4 and a['pass']==all(score(e,b)[1] for e,b in zip(a['end'],r['base']))
 stats={arm:{'passes':sum(r[arm]['pass'] for r in good),'budget':sum(r[arm]['budget'] for r in good),'cross':sum(all(score(e,b)[3] for e,b in zip(r[arm]['end'],r['base'])) for r in good),'support':sum(all(e['valid'] and e['native']['support'] and e['native']['payload']>=2 for e in r[arm]['end']) for r in good)} for arm in ['B','H','F']}
 for arm,s in stats.items():
  assert s['passes']==assumptions['pass'+arm] and s['budget']==assumptions['budget'+arm] and s['cross']==assumptions['cross'+arm] and s['support']==assumptions['support'+arm]
 assert len({s['budget'] for s in stats.values()})==1
 crosspass=lambda r,arm:all(score(e,b)[3] for e,b in zip(r[arm]['end'],r['base']))
 pairedCross={arm:{'winF':sum(crosspass(r,'F') and not crosspass(r,arm) for r in good),'lossF':sum(not crosspass(r,'F') and crosspass(r,arm) for r in good)} for arm in ['B','H']}
 hashes=[h for s in data for h in s['sourceHash']]; assert len(hashes)==len(set(hashes))
 cross=sum(r['search']['actualNominal'] for r in good)+len(good)*16
 native=cross+sum(s['sourceDiscoveryAssays'] for s in data)
 assert cross==assumptions['crossAssays'] and native==assumptions['nativeAssays']
 out[mode]={'expected':expected,'paired':len(good),'abstentions':len(rows)-len(good),'sourceHashes':hashes,'arms':stats,'pairedCross':pairedCross,'nativeCalls':native,'crossCalls':cross,'audit':'connected-bridge eligibility, common budget, shared prefix, winner replay, feedback neighborhood and dual gates checked','files':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in fs}}
assert not set(out['dev']['sourceHashes'])&set(out['holdout']['sourceHashes'])
p=(D/'INTERRUPCAO-holdout.stdout').read_text().splitlines()
q=(D/'RESULTADO-holdout-recuperado.stdout').read_text().splitlines()
assert p and len(p)<len(q) and [json.loads(x) for x in p]==[json.loads(x) for x in q[:len(p)]]
out['recovery']={'interrupted_completed_seed_summaries':len(p),'reproduced_exactly':True,'counted_repeats_as_new':False}
print(json.dumps(out,indent=2))

