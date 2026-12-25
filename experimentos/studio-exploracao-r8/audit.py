import json,pathlib,math,hashlib,collections
D=pathlib.Path('.')
def qualified(e): return e['valid'] and e['support'] and e['payload']>=2
def cross(e,b): return e['native']['transmission'] and e['cross']>=.035 and e['cross']-b['cross']>=.02
def dual(e,b): return e['valid'] and qualified(e['native']) and cross(e,b)
result={}
for mode,worlds in [('dev',2),('holdout',12)]:
 files=sorted(D.glob(f'SEED-{mode}-*.json')); data=[json.loads(f.read_text()) for f in files];assert len(data)==worlds
 summary=json.loads((D/f'SUMARIO-{mode}.json').read_text())['totals']
 decisions=[d for s in data for d in s['prequalification']['decisions']]
 rows=[r for s in data for r in s['rows']]
 selections=[e for s in data for e in s['prequalification']['selected']]
 good=[r for r in rows if 'abstain' not in r]
 assert len(rows)==worlds*2 and len(decisions)==summary['actualProposals'] and len(good)==summary['paired'] and len(selections)==summary['selected']
 for s in data:
  decisions0=s['prequalification']['decisions']; selected0=s['prequalification']['selected']; assert len(selected0)<=2 and len({r['k'] for r in selected0})==len(selected0)
  assert s['prequalification']['extra']==sum(len(d.get('evidence',[]))==3 for d in decisions0)
  assert [d['index'] for d in decisions0 if d['reason']=='selected']==[r['index'] for r in selected0]
  for d in decisions0:
   e=d.get('evidence')
   if not e: assert d['reason']=='no-rig';continue
   assert len(e) in [2,3]
   if len(e)==3: assert qualified(e[0]) and qualified(e[1])
   else: assert not all(qualified(x) for x in e)
   if d['reason'].startswith('qualified') or d['reason']=='selected':assert len(e)==3 and all(qualified(x) for x in e)
  for r in s['rows']:
   if 'abstain' in r: continue
   parent=selected0[r['slot']]; assert parent['index']==r['supportIndex'] and parent['rig']==r['passiveRig'] and parent['evidence']==r['preEvidence']
   p=r['passiveRig']; q=r['baseRig']; assert q['nodes'][:len(p['nodes'])]==p['nodes'] and q['edges'][:len(p['edges'])]==p['edges']
   assert q['time']==p['time'] and q['sourceCycle']==p['sourceCycle']
   mapping=dict(r['pose']['motorIds']); ns={n['id']:n for n in q['nodes']}; pp=set(r['passive']); mm=set(ns)-pp
   old={n['id']:n for n in r['motorOriginal']['nodes']}; assert set(old)==set(mapping) and set(mapping.values())==mm
   for oid,x in old.items():
    n=ns[mapping[oid]]; assert n['pin']==x['pin'] and n['mass']==x['mass']
    for yid,y in old.items():
     assert abs(math.dist([x[k] for k in 'xyz'],[y[k] for k in 'xyz'])-math.dist([n[k] for k in 'xyz'],[ns[mapping[yid]][k] for k in 'xyz']))<1e-8
   sh=r['search']['shared']; k=r['search']['budget']; assert r['search']['actualNominal']==sh+3*(k-sh)
   assert r['B']['trace'][:sh]==r['H']['trace'][:sh]==r['F']['trace'][:sh]
   for arm in ['B','H','F']:
    a=r[arm]; assert len(a['trace'])==k==a['budget']==min(6,r['pool'])
    assert len({x['o']['k'] for x in a['trace']})==k
    for t in a['trace']:
     bs=t['o']['bridges'];assert len(bs)==2 and len({x for x,y in bs})==len({y for x,y in bs})==2
     for x,y in bs:
      assert x in pp and y in mm
      assert .8*r['length']-1e-9<=math.dist([ns[x][k] for k in 'xyz'],[ns[y][k] for k in 'xyz'])<=1.2*r['length']+1e-9
    assert len(a['end'])==4 and a['end'][0]==a['winner']['evidence']
    assert a['dual']==all(dual(e,b) for e,b in zip(a['end'],r['base']))
    for e in a['retention']:assert e['retained']==(e['valid'] and e['payload']>=2 and e['above'] and e['drop']<=.25 and e['strain']<=.15)
 hashes=[h for s in data for h in s['sourceHash'] if h];assert len(set(hashes))==len(hashes)
 native=sum(s['sourceDiscoveryAssays']+s['prequalification']['extra'] for s in data)+sum(r['search']['actualNominal'] for r in good)+16*len(good)
 assert native==summary['nativeAssays']
 stats={a:{'dual':sum(r[a]['dual'] for r in good),'retained':sum(all(e['retained'] for e in r[a]['retention']) for r in good),'nominals':sum(r[a]['budget'] for r in good)} for a in ['B','H','F']}
 assert len({s['nominals'] for s in stats.values()})==1
 for a,s in stats.items():
  assert s['dual']==summary['pass'+a] and s['retained']==summary['retained'+a] and s['nominals']==summary['budget'+a]
 result[mode]={'worlds':worlds,'sourceHashes':hashes,'proposals':len(decisions),'slots':len(rows),'qualified':sum(len(d.get('evidence',[]))==3 and all(qualified(e) for e in d['evidence']) for d in decisions),'selected':len(selections),'paired':len(good),'stageReasons':dict(collections.Counter(d['reason'] for d in decisions)),'abstentions':dict(collections.Counter(r['abstain'] for r in rows if 'abstain' in r)),'motorAttemptReasons':dict(collections.Counter(a['reason'] for r in rows for a in r.get('attempts',[]))),'assessment':stats,'nativeCalls':native,'files':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in files}}
assert not set(result['dev']['sourceHashes'])&set(result['holdout']['sourceHashes'])
p=(D/'RESULTADO-holdout.stdout').read_text().splitlines()
q=(D/'RESULTADO-holdout-retomado.stdout').read_text().splitlines()
assert p and len(p)==8 and [json.loads(x) for x in p]==[json.loads(x) for x in q[:len(p)]]
result['resumption']={'checkpoint_seeds':len(p),'summaries_equal_after_reload':True,'rerun_complete_seeds':False}
print(json.dumps(result,indent=2))
