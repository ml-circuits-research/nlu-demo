"""Recount the frozen initial context experiment, including interrupted jobs."""
from collections import Counter
import hashlib
import json
import random
from pathlib import Path
from statistics import median

base=Path(__file__).resolve().parents[2]/'results/context/paired'
levels=['short','512','1024','4096']
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
traces={}
skipped={'predictMs','elapsedMs','readerMs','requestMs'}
def outcomes(x):
    return {k:v for k,v in x.items() if k not in skipped}
def read(p):
    traces[str(p.relative_to(base))]=digest(p)
    return [json.loads(x) for x in p.read_text().splitlines()]
def load(key):
    f=base/(key+'.jsonl')
    rows=read(f)
    if key.startswith('wireVSS-4096'):
        full=read(base/'repeat'/f.name)
        assert len(rows)==107
        assert all(outcomes(x)==outcomes(y) for x,y in zip(rows,full))
        rows=full
    assert len(rows)==128
    groups={}
    for r in rows:
        assert r['limit']==12 and r['workingWires']==8192
        assert r['pass']==(r['stage']=='pass')
        groups.setdefault(r['level'],{})[r['id']]=r
    assert list(groups)==levels
    assert all(len(g)==32 for g in groups.values())
    assert len({r['weightsSha256'] for r in rows})==1
    return groups

def matched(a,b):
    assert a.keys()==b.keys()
    comparisons=[]
    topics={}
    for i in a:
        x,y=a[i],b[i]
        assert all(x[k]==y[k] for k in ['say','syntax','expected','group','id','casesSha256','readerSha256'])
        if x['level']==y['level']:
            assert x['initialSceneSha256']==y['initialSceneSha256']
        if x['capacity'] or y['capacity']:continue
        comparisons.append((x['pass'],y['pass']))
        topics.setdefault(x['group'],[]).append(int(y['pass'])-int(x['pass']))
    gains=sum(not x and y for x,y in comparisons)
    losses=sum(x and not y for x,y in comparisons)
    ci=None
    if topics:
        rng=random.Random(731)
        groups=list(topics.values())
        estimates=[]
        for _ in range(10000):
            sample=rng.choices(groups,k=len(groups))
            estimates.append(100*sum(map(sum,sample))/sum(map(len,sample)))
        estimates.sort()
        ci=[round(estimates[int(9999*p)],2) for p in (.025,.975)]
    return dict(pairs=len(comparisons),topics=len(topics),gain=gains,loss=losses,intervalPP=ci)

def summary(rows):
    v=list(rows.values())
    visible=[r for r in v if not r['capacity']]
    ms=[r['predictMs'] for r in visible if r.get('predictMs') is not None]
    f=lambda key:[min(r[key] for r in v),max(r[key] for r in v)]
    return dict(requests=len(v),comparable=len(visible),correct=sum(r['pass'] for r in visible),
                stages=Counter(r['stage'] for r in v),
                errors=Counter(r['error'] for r in visible if r['error']),
                initialPositions=f('initialPositions'),maxPositions=f('maxPositions'),
                timed=len(ms),medianPredictMs=round(median(ms),1) if ms else None,
                medianElapsedMs=round(median(r['elapsedMs'] for r in visible),1) if visible else None)

data={k:load(k) for k in ['toolVSS-256','toolVSS-4096','wireVSS-256','wireVSS-4096','wireVSS-4096-fit']}
results={}
table=[]
for key,runs in data.items():
    parent=key.replace('-fit','') if key.endswith('-fit') else key.replace('4096','256')
    entry=results[key]={}
    for level,group in runs.items():
        row=entry[level]=summary(group)
        row['weights']=next(iter(group.values()))['weightsSha256']
        row['vsShort']=matched(runs['short'],group)
        row['vsParent']=matched(data[parent][level],group)
        s=row['stages']
        fmt=lambda x:'+'+str(x['gain'])+' / −'+str(x['loss']) if x['pairs'] else '—'
        ms=row['medianPredictMs']
        table.append('| '+' | '.join(map(str,[key,level,'–'.join(map(str,row['initialPositions'])),
            str(row['correct'])+'/'+str(row['comparable']) if row['comparable'] else '—',
            s['capacity'],s['predict'],s['mismatch'],fmt(row['vsShort']),fmt(row['vsParent']) if key!=parent else '—',
            ms if ms is not None else '—']))+' |')
for key in ['toolVSS','wireVSS']:
    left=data[key+'-256']['short']
    right=data[key+'-4096']['short']
    results[key+'-short-action-changes']=sum(left[i]['calls']!=right[i]['calls'] for i in left)
(base/'report.json').write_text(json.dumps(dict(files=traces,results=results),indent=2)+'\n')
intro="""# Initial window comparison

The [registration](https://github.com/ml-circuits-research/wireVM-webmeet/blob/6b9fa35/tools/context/README.md) predates scoring. These visible development cases test a single edit among distractors. Each size uses the same 32 requests from eight topics and the same reader outputs. The measurements use the historical editor and a 12-call cap. Expanded wireVSS copies its trained position table. The fit arm received three passes on 128 separate training pairs. No benchmark prompt selected a checkpoint.

The graph comparison includes collateral changes. Correct counts exclude capacity failures. Every row has 32 attempts. The predictor column counts failures in prediction or execution. The mismatch column counts completed transactions with the wrong result. Paired columns count gains and losses on jointly supported requests. Short compares to the same weights on the initial board. Parent compares to the unadjusted capacity or, for the fit, to the copied model at the same size. The last column gives median Node prediction time in milliseconds where recorded, excluding the reader. [Browser measurements](../browser/) are separate.

| Model | Level | Initial positions | Correct | Capacity | Predictor | Mismatch | vs short | vs parent | ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|"""
footer="""[Raw recount](report.json) includes errors, timing sample sizes, archive digests and percentile intervals for paired changes in percentage points. The interval resamples the eight whole topics 10,000 times with seed 731. The small number of topics and single fit limit interpretation. Capacity and correctness answer different questions. The boards test interference, not recall of earlier conversation.

Both original 4,096-position wireVSS runs stopped after 107 results. Each [repeat](repeat/) ran the full 128 cases again, without case changes. The script checks that all 107 overlapping rows per arm agree in every field except timing. Only the complete repeats contribute to the table. Jobs gpu-79d4b050105c and gpu-7310ae5b16eb ran these repeats. All original rows are preserved."""
(base/'README.md').write_text(intro+'\n'+'\n'.join(table)+'\n\n'+footer+'\n')
print('\n'.join(table))
