"""CAIN Studio bounded QD benchmark: synthetic genotypes, no external actions."""
import math,time,json,pathlib
import numpy as np

BUDGET=384;INIT=16;BINS=10;ARMS=('A_hill','B_recombine','R_random','M_map_novelty','H_inverse')
# Lands: separated utility peaks, broad ridge, deceptive valley; no training on holdout seeds.
LANDS={
 'dev_peaks':([(0.15,.2,.2,.25),(.82,.81,.78,.85)],[.7,1.0],[.14,.10],0),
 'holdout_islands':([(.15,.2,.18,.22),(.85,.82,.88,.83),(.2,.82,.7,.18)],[.76,1,.83],[.13,.085,.11],1),
 'holdout_ridge':([(.2,.25,.8,.72),(.8,.19,.25,.76),(.68,.72,.34,.22)],[.85,1,.93],[.19,.13,.09],2),
 'holdout_deceptive':([(.2,.2,.2,.2),(.82,.78,.8,.86)],[.88,1],[.22,.07],3),
 'holdout_multimodal':([(.12,.82,.22,.8),(.83,.18,.78,.2),(.75,.8,.16,.18),(.18,.2,.78,.83)],[.93,1,.89,.91],[.12,.13,.10,.12],4)}
def behavior(x,variant):
 a,b,c,d=x;v=variant
 # No direct genotype identity; nonlinearity and cross-features. Exactly bounded.
 return np.array([np.clip(.5+.28*np.sin((a+c*(v+1))*np.pi)-.22*np.cos((b+d)*np.pi),0,1),np.clip(.5+.35*(a-d)+.15*np.sin((b-c)*np.pi*(v+1)),0,1)])
def oracle(x,land):
 centers,heights,widths,v=LANDS[land]
 # Independent scalar utility; not a function of descriptor or search state.
 scores=[height*math.exp(-float(np.sum((x-np.asarray(c))**2))/(2*w*w)) for c,height,w in zip(centers,heights,widths)]
 return float(max(scores)),behavior(x,v)
def cell(b):return tuple(np.minimum(BINS-1,np.floor(b*BINS).astype(int)))
def poly(b):
 x,y=b;return [1,x,y,x*x,x*y,y*y]
def run(land,seed,arm):
 start=time.perf_counter();rng=np.random.default_rng(seed);init=rng.random((INIT,4));rng=np.random.default_rng(seed+100000)
 archive={};xs=[];bs=[];us=[];nov=[];best=0;hits=0;attempts=0;inverse_fits=0;promoted=0;model=None
 def add(x):
  nonlocal best,promoted
  u,b=oracle(x,land);k=cell(b)
  n=1. if not bs else float(np.mean(np.sort(np.linalg.norm(np.asarray(bs)-b,axis=1))[:min(5,len(bs))]))
  xs.append(x.copy());bs.append(b);us.append(u);nov.append(n);best=max(best,u)
  if u>=.7:promoted+=1
  if k not in archive or u>archive[k][0]:archive[k]=(u,x.copy(),b.copy())
  return k
 for x in init:add(x)
 for i in range(INIT,BUDGET):
  if arm=='R_random':x=rng.random(4)
  elif arm=='A_hill':
   x=np.clip(xs[int(np.argmax(us))]+rng.normal(0,.12,4),0,1)
  elif arm=='B_recombine':
   top=np.argsort(us)[-min(8,len(us)):];a,b=rng.choice(top,size=2)
   if rng.random()<.15:x=rng.random(4)
   else:x=np.clip(np.where(rng.random(4)<.5,xs[a],xs[b])+rng.normal(0,.10,4),0,1)
  else:
   # same research archive, including low utility, and novelty memory separate from promotion.
   empty=[(a,b) for a in range(BINS) for b in range(BINS) if (a,b) not in archive]
   use_inverse=arm=='H_inverse' and len(xs)>=128 and len(archive)>=32 and empty and rng.random()<.35
   if use_inverse:
    if model is None or inverse_fits==0 or i%16==0:
     values=list(archive.values());P=np.asarray([poly(v[2]) for v in values]);Y=np.asarray([v[1] for v in values]);reg=np.eye(P.shape[1])*.1;reg[0,0]=0
     model=np.linalg.solve(P.T@P+reg,P.T@Y);inverse_fits+=1
    target=empty[int(rng.integers(len(empty)))];b=(np.asarray(target)+.5)/BINS
    x=np.clip(np.asarray(poly(b))@model+rng.normal(0,.05,4),0,1);attempts+=1
   else:
    target=None
    u=rng.random()
    if u<.12:x=rng.random(4)
    else:
     if u<.5:parent=xs[int(rng.choice(np.argsort(nov)[-min(12,len(nov)):]))]
     else:parent=list(archive.values())[int(rng.integers(len(archive)))][1]
     x=np.clip(parent+rng.normal(0,.13,4),0,1)
  k=add(x)
  if arm in ('M_map_novelty','H_inverse') and use_inverse and k==target:hits+=1
 assert len(xs)==BUDGET
 return {'land':land,'seed':seed,'arm':arm,'evals':len(xs),'coverage':len(archive),'qd':sum(v[0] for v in archive.values()),'best':best,'valid_discoveries':promoted,'valid_niches':sum(v[0]>=.7 for v in archive.values()),'inverse_attempts':attempts,'inverse_hits':hits,'inverse_fits':inverse_fits,'elapsed_ms':(time.perf_counter()-start)*1000}
def trajectories():
 # Controlled observations: same end, distinct temporal history; absence and opposites.
 def desc(seq,present,reference):
  a=np.asarray(seq,float);d=np.diff(a);return [float(a[-1]),float(a.mean()),float(d[-1]),float((a[-1]-a[0])/len(d)),float(np.sum(abs(d))),int(not present),float(a[-1]-reference)]
 tests=[('rising',[0,1,2],True,1),('falling',[4,3,2],True,1),('oscillating',[2,4,2],True,1),('absent',[0,0,0],False,1),('observed_zero',[0,0,0],True,1),('opposite',[2,1,0],True,1)]
 result={name:desc(s,p,r) for name,s,p,r in tests}
 assert result['rising'][0]==result['falling'][0]==result['oscillating'][0]
 assert result['rising'][2]>0 and result['falling'][2]<0 and result['oscillating'][4]>result['rising'][4]
 assert result['absent'][5]==1 and result['observed_zero'][5]==0 and result['opposite'][6]<0<result['rising'][6]
 end=np.array([v[0] for v in result.values()]);full={tuple(v) for v in result.values()}
 return {'cases':len(tests),'end_only_unique':len(set(end)),'full_unique':len(full),'descriptors':result,'ablation':'end-only collisions; velocity/trend/accumulation/absence/opposite distinguish trajectories; not proof utility gain'}
if __name__=='__main__':
 D=pathlib.Path(__file__).resolve().parent
 # Dev sanity only; seeds distinct, no tuning.
 dev=[run('dev_peaks',s,a) for s in (71001,71003) for a in ARMS];print('DEV complete',flush=True)
 rows=[]
 for land in [k for k in LANDS if k.startswith('holdout')]:
  for i,seed in enumerate([72001,72007,72019,72031,72043,72059]):
   # alternate order; exact same seed and initial pool
   arms=ARMS[i%len(ARMS):]+ARMS[:i%len(ARMS)]
   rows.extend(run(land,seed,a) for a in arms)
  print(land,'complete',flush=True)
 summary={a:{k:float(np.mean([r[k] for r in rows if r['arm']==a])) for k in ['coverage','qd','best','valid_niches','valid_discoveries','inverse_attempts','inverse_hits','elapsed_ms']} for a in ARMS}
 M,H=summary['M_map_novelty'],summary['H_inverse'];strong=max(summary[a]['best'] for a in ('A_hill','B_recombine','R_random'))
 gates={'fixed_budget':all(r['evals']==BUDGET for r in rows+dev),'inverse_activated':sum(r['inverse_attempts'] for r in rows if r['arm']=='H_inverse')>0,'inverse_coverage':H['coverage']>=M['coverage']+1,'inverse_utility':H['best']>=M['best']-.01,'map_or_hybrid_best_vs_strong':max(M['best'],H['best'])>=strong-.01,'map_coverage_vs_strong':max(M['coverage'],H['coverage'])>=max(summary[a]['coverage'] for a in ('A_hill','B_recombine','R_random'))+1}
 report={'scope':'synthetic fair budget only','gates':gates,'summary':summary,'dev':dev,'holdout':rows,'trajectory':trajectories(),'total_holdout_oracle_evals':sum(r['evals'] for r in rows)}
 (D/'fair-proof.json').write_text(json.dumps(report,indent=2));print(json.dumps({'gates':gates,'summary':summary,'trajectory':report['trajectory'],'evals':report['total_holdout_oracle_evals']}))
