"""Report full reply times and first differences with and without prefix reuse."""
from pathlib import Path
from hashlib import sha256
import json
from statistics import median
import sys

root=Path(__file__).resolve().parents[2]/'results/context/latency'
models=root.parents[5]/'wireVM-webmeet/models'
digest=lambda p:sha256(p.read_bytes()).hexdigest()
name,job=sys.argv[1:3]
assert job.startswith('gpu-')
src=root/(name+'.jsonl')
rows=list(map(json.loads,src.read_bytes().splitlines()))
assert len(rows)==len({r['visitor'] for r in rows})==20
first=rows[0]
assert first['id']+'-'+first['setting']==name
model=models/first['id'].split('-')[0]/'weights/candidates'/first['family']/(first['id']+'.zip')
assert first['weights']==digest(model)
for r in rows:
    assert all(r[k]==first[k] for k in ('id','source','weights','family','setting','node'))
    assert len(r['turns'])==10 or r['stopped']
    for n,t in enumerate(r['turns'],1):
        assert t['turn']==n and t['ms']>=0
        assert t['question']['status'] is None
        if n>1:assert r['turns'][n-2]['next']==t['question']

def record(k):
    turns=[r['turns'][k-1] for r in rows if len(r['turns'])>=k]
    ok=[t for t in turns if 'state' in t]
    def mid(xs):return median(xs) if xs else None
    return dict(reply=k,attempts=len(turns),committed=len(ok),medianMs=mid([t['ms'] for t in turns]),
                committedMedianMs=mid([t['ms'] for t in ok]),maxMs=max((t['ms'] for t in turns),default=None),
                decisions=sum(t.get('decisions',len(t['steps'])) for t in turns),
                over20=sum(t.get('decisions',len(t['steps']))>20 for t in turns),
                maxPositions=max((s['positions'] for t in turns for s in t['steps']),default=None),
                reused=sum(s.get('reused',0) for t in turns for s in t['steps']))
info=dict(job=job,transcripts=src.name,sha256=digest(src),weights=first['weights'],visitors=20,
          reachedTen=sum(len(r['turns'])==10 for r in rows),
          committedTen=sum(len(r['turns'])==10 and not r['stopped'] for r in rows),
          timings=[record(i) for i in range(1,11)])
if name=='wireVSS-interleaved-copied-reuse':
    original=root/'wireVSS-interleaved-copied-default.jsonl'
    old=list(map(json.loads,original.read_bytes().splitlines()))
    def trajectory(x):
        return (x['visitor'],x['source'],x['weights'],x['stopped'],
                [{k:v for k,v in t.items() if k not in ('ms','steps')} for t in x['turns']])
    info['parity']=dict(reference=digest(original),changed=[a['visitor'] for a,b in zip(rows,old,strict=True)
                                                          if trajectory(a)!=trajectory(b)])
payload=json.dumps(info,indent=2)+'\n'
path=src.with_suffix('.json')
if '--check' in sys.argv:assert path.read_text()==payload
else:
    with path.open('x') as f:f.write(payload)
    print(name,job,[(i['attempts'],i['committed'],round(i['medianMs'] or 0)) for i in info['timings'] if i['reply'] in (1,5,10)],info.get('parity'))
