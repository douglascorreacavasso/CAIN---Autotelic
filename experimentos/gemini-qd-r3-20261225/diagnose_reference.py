import reference as r,numpy as np,json,pathlib,time
orig=r.avaliar_candidato;rows=[]
for name,fn in [('utility',r.rodar_utilidade),('genetic',r.rodar_genetico),('hybrid',r.rodar_hibrido)]:
 for seed in range(10):
  full=[]
  def counted(x):
   b,u=orig(x);full.append((r.celula_grade(b),u));return b,u
  r.avaliar_candidato=counted
  start=time.perf_counter();u,c=fn(seed);rows.append({'method':name,'seed':seed,'returned_best':u,'returned_coverage':c,'evaluations':len(full),'visited_coverage':len(set(k for k,v in full)),'observed_best':max(v for k,v in full),'ms':(time.perf_counter()-start)*1000})
r.avaliar_candidato=orig
summary={name:{k:float(np.mean([x[k] for x in rows if x['method']==name])) for k in ['returned_best','returned_coverage','evaluations','visited_coverage','observed_best','ms']}|{'returned_global_count':sum(x['returned_best']>.90 for x in rows if x['method']==name),'observed_global_count':sum(x['observed_best']>.90 for x in rows if x['method']==name)} for name in ['utility','genetic','hybrid']}
pathlib.Path(__file__).with_name('reference-diagnostic.json').write_text(json.dumps({'summary':summary,'rows':rows,'note':'Original logic/defaults unchanged. All oracle calls counted. Returned coverage unlike common visited coverage.'},indent=2));print(json.dumps(summary))
