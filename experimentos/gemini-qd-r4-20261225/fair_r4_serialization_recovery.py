"""R4 fixed two-lane QD; independent synthetic landscapes, no inverse."""
import math,time,json,pathlib
import numpy as np
BUDGET=384;INIT=16;BINS=10;ARMS=('A','B','R','M','T')
LANDS={
 'dev_new':([(.35,.1,.45,.2),(.7,.8,.66,.86)],[.85,1],[.16,.11],5),
 'holdout_offset_islands':([(.12,.4,.22,.8),(.78,.85,.12,.35),(.9,.15,.75,.66)],[.88,1,.91],[.12,.14,.09],6),
 'holdout_parallel':([(.24,.7,.32,.74),(.68,.3,.72,.22),(.45,.45,.85,.82)],[.91,1,.8],[.18,.12,.08],7),
 'holdout_tight_deception':([(.28,.31,.25,.44),(.91,.66,.79,.17)],[.94,1],[.18,.065],8),
 'holdout_crossed_peaks':([(.15,.17,.82,.76),(.75,.24,.61,.33),(.41,.81,.12,.67),(.83,.74,.26,.11)],[.86,1,.94,.89],[.13,.14,.11,.1],9)}
def oracle(x,land):
 centers,heights,widths,v=LANDS[land]
 scores=[h*math.exp(-float(np.sum((x-np.array(c))**2))/(2*w*w)) for c,h,w in zip(centers,heights,widths)]
 a,b,c,d=x
 # new independent cross-feature descriptor
 behavior=np.array([np.clip(.5+.28*np.sin((a+d*(v+1))*np.pi)-.18*np.cos((b+c)*np.pi),0,1),np.clip(.5+.32*(c-b)+.18*np.sin((a-d)*np.pi*(v+1)),0,1)])
 return float(max(scores)),behavior
def cell(b):return tuple(np.minimum(BINS-1,np.floor(b*BINS).astype(int)))
def run(land,seed,arm):
 t=time.perf_counter();rng=np.random.default_rng(seed);init=rng.random((INIT,4));rng=np.random.default_rng(seed+110000)
 archive={};useful={};xs=[];bs=[];us=[];nov=[];lanes={'utility':0,'frontier':0,'initial':0}
 def add(x,lane):
  u,b=oracle(x,land);k=cell(b);n=1. if not bs else float(np.mean(np.sort(np.linalg.norm(np.asarray(bs)-b,axis=1))[:min(5,len(bs))]))
  xs.append(x.copy());bs.append(b);us.append(u);nov.append(n);lanes[lane]+=1
  if k not in archive or u>archive[k][0]:archive[k]=(u,x.copy())
  if u>=.7 and (k not in useful or u>useful[k][0]):useful[k]=(u,x.copy())
 for x in init:add(x,'initial')
 def frontier():
  u=rng.random()
  if u<.12:return rng.random(4)
  if u<.5:p=xs[int(rng.choice(np.argsort(nov)[-min(12,len(nov)):]))]
  else:p=list(archive.values())[int(rng.integers(len(archive)))][1]
  return np.clip(p+rng.normal(0,.13,4),0,1)
 def utility():return np.clip(xs[int(np.argmax(us))]+rng.normal(0,.12,4),0,1)
 for i in range(INIT,BUDGET):
  lane='utility'
  if arm=='R':x=rng.random(4)
  elif arm=='A':x=utility()
  elif arm=='B':
   top=np.argsort(us)[-min(8,len(us)):];a,b=rng.choice(top,size=2);x=rng.random(4) if rng.random()<.15 else np.clip(np.where(rng.random(4)<.5,xs[a],xs[b])+rng.normal(0,.10,4),0,1)
  elif arm=='M':x=frontier();lane='frontier'
  elif (i-INIT)%4==3:x=frontier();lane='frontier'
  else:x=utility()
  add(x,lane)
 assert len(xs)==BUDGET
 if arm=='T':assert lanes=={'utility':276,'frontier':92,'initial':16}
 return {'land':land,'seed':seed,'arm':arm,'evaluations':len(xs),'lanes':lanes,'best':max(us),'coverage':len(archive),'useful_niches':len(useful),'useful_cells':[list(k) for k in sorted(useful)],'qd':sum(v[0] for v in archive.values()),'elapsed_ms':(time.perf_counter()-t)*1000}
def temporal(seq,present,reference):
 d=np.diff(seq);return (seq[-1],float(d[-1]),float((seq[-1]-seq[0])/len(d)),float(sum(abs(d))),int(not present),seq[-1]-reference)
def compare(rows):
 summary={a:{k:float(np.mean([r[k] for r in rows if r['arm']==a])) for k in ['best','coverage','useful_niches','qd','elapsed_ms']} for a in ARMS}
 pairs=[]
 for land in sorted(set(r['land'] for r in rows)):
  for seed in sorted(set(r['seed'] for r in rows if r['land']==land)):
   a={r['arm']:r for r in rows if r['land']==land and r['seed']==seed};T=a['T'];strong=max(a['A']['best'],a['B']['best'])
   useful=set(map(tuple,T['useful_cells']));base=set(map(tuple,a['A']['useful_cells']))|set(map(tuple,a['B']['useful_cells']))
   pairs.append({'land':land,'seed':seed,'T_minus_strong_best':T['best']-strong,'useful_novel_vs_union':len(useful-base),'within_005':T['best']>=strong-.05})
 T=summary['T'];gates={'equal_budget':all(r['evaluations']==BUDGET for r in rows),'utility_mean':T['best']>=max(summary[a]['best'] for a in ('A','B'))-.01,'paired_utility':sum(p['within_005'] for p in pairs)>=.75*len(pairs),'useful_niches':T['useful_niches']>=max(summary[a]['useful_niches'] for a in ('A','B'))+.5}
 return summary,pairs,gates
if __name__=='__main__':
 D=pathlib.Path(__file__).resolve().parent;dev=[run('dev_new',s,a) for s in (75001,75011) for a in ARMS];print('dev done',flush=True);rows=[]
 for land in [k for k in LANDS if k.startswith('holdout')]:
  for i,s in enumerate((76001,76013,76027,76039,76051,76069)):
   order=ARMS[i%5:]+ARMS[:i%5];rows.extend(run(land,s,a) for a in order)
  print(land,'done',flush=True)
 summary,pairs,gates=compare(rows)
 seqs=[([1,2,4],True,2),([7,5,4],True,2),([4,7,4],True,2),([0,0,0],True,2),([0,0,0],False,2),([4,2,0],True,2)]
 desc=[temporal(*s) for s in seqs];assert len(set(desc))==6 and len({s[0][-1] for s in seqs})==2
 report={'summary':summary,'pairs':pairs,'gates':gates,'dev':dev,'holdout':rows,'evals':sum(r['evaluations'] for r in rows),'temporal_ablation':{'full_unique':6,'end_only':2,'utility_gain_proved':False},'promoted':False}
 (D/'fair-r4-proof.json').write_text(json.dumps(report,indent=2,default=lambda v:v.item()));print(json.dumps({'summary':summary,'gates':gates,'mean_useful_novel_vs_union':float(np.mean([p['useful_novel_vs_union'] for p in pairs])),'paired_within':sum(p['within_005'] for p in pairs),'evals':report['evals']}))
