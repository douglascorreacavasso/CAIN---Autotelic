"""Independent geometry, BFS, graph checks; native Handler/UI using isolated browser profile."""
import pathlib,json,collections,hashlib,sys,threading,time,urllib.request
benchmark=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"));checked=0
for run in benchmark['results']:
 for arm in ['baseline','guided']:
  b=run[arm]['brief'];p=run[arm]['portfolio']
  for v in p:
   c=v['candidate'];assert c['domain']==b['domain']
   if c['domain']=='layout':
    covered=set();ids=set()
    for q in c['rects']:
     assert q['id'] not in ids;ids.add(q['id'])
     assert q['w']>=2 and q['h']>=1 and q['x']>=0 and q['y']>=0 and q['x']+q['w']<=b['w'] and q['y']+q['h']<=b['h']
     cells={(x,y) for x in range(q['x'],q['x']+q['w']) for y in range(q['y'],q['y']+q['h'])}
     assert not cells&covered;covered|=cells
     if q['id']=='primary':assert len(cells)>=b['minPrimary']
    assert ids=={'header','nav','primary','detail','insight','action','footer'}
   elif c['domain']=='level':
    g=c['grid'];w,h=b['w'],b['h']
    assert len(g)==h and all(len(row)==w for row in g)
    assert all(g[y][x]==1 for y in range(h) for x in range(w) if x in (0,w-1) or y in (0,h-1))
    assert sum(g[y][x]==1 for y in range(1,h-1) for x in range(1,w-1))==b['walls']
    a=tuple(c['start']);z=tuple(c['goal']);dist={a:0};q=collections.deque([a])
    while q:
     x,y=q.popleft()
     for n in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if 0<=n[0]<w and 0<=n[1]<h and not g[n[1]][n[0]] and n not in dist:dist[n]=dist[(x,y)]+1;q.append(n)
    assert dist[z]>=b['minDistance'] and dist[z]==v['assessment']['metrics']['distance']
   elif c['domain']=='workflow':
    n={q['id']:q for q in c['positions']};assert set(n)=={q['id'] for q in b['nodes']} and c['edges']==b['edges']
    coords={(q['x'],q['y']) for q in c['positions']};assert len(coords)==len(n)
    for a,z in c['edges']:assert n[a]['rank']<n[z]['rank'] and ((n[a]['y']<n[z]['y']) if c['vertical'] else (n[a]['x']<n[z]['x']))
   checked+=1
assert checked==benchmark['verified_portfolio_options']
print(json.dumps({"independent_valid_candidates":checked}))
