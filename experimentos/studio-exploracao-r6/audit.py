import pathlib,json,statistics,hashlib
D=pathlib.Path('.')
out={}
for mode,count in [('dev',24),('holdout',96)]:
    files=sorted(D.glob(f'SEED-{mode}-*.json'))
    seeds=[json.loads(f.read_text()) for f in files]
    rows=[r for s in seeds for r in s['rows']]
    assert len(rows)==count and not any(r.get('invalid') for r in rows)
    assert len(set(s['sourceHash'] for s in seeds))==len(seeds)
    for r in rows:
        for arm in ['A','B','C']:
            data=r[arm]; assert data['pass']==all(e['valid'] and e['support'] and e['payload']>=2 for e in data['evidence'])
            assert len(data['evidence'])==4
        b,c=r['B']['trace'],r['C']['trace']
        assert len(b)==len(c)==r['search']['budget']
        assert b[:r['search']['shared']]==c[:r['search']['shared']]
        for tr in [b,c]: assert len({x['k'] for x in tr})==len(tr)
        for i,x in enumerate(c):
            if x['origin']=='feedback-composition':
                assert all(p in {y['k'] for y in c[:i]} for p in x['parents'])
                assert len(x['op']['rm'])==len(x['op']['add'])==2
        assert r['search']['actualNominal']==r['search']['shared']-1+2*(len(b)-r['search']['shared'])
    ensure=json.loads((D/f'SUMARIO-{mode}.json').read_text())['totals']
    recalc={x:sum(r[x]['pass'] for r in rows) for x in ['A','B','C']}
    nom=sum(r['search']['budget'] for r in rows); calls=sum(r['search']['actualNominal'] for r in rows)+len(rows)*14+sum(s['archiveAssays'] for s in seeds)
    assert all(ensure['pass'+x]==recalc[x] for x in recalc)
    assert calls==ensure['actualTotalAssays'] and nom==ensure['nominalBudgetB']==ensure['nominalBudgetC']
    out[mode]={'files':len(files),'rows':len(rows),'passes':recalc,'nominal_per_arm':nom,'calls':calls,'seed_hashes':[s['sourceHash'] for s in seeds],'evidence_consistency':True,'feedback_parent_order':True,'matched_shared_prefix':True,'all_receipts_sha256':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in files}}
assert not set(out['dev']['seed_hashes']) & set(out['holdout']['seed_hashes'])
print(json.dumps(out,indent=2))

