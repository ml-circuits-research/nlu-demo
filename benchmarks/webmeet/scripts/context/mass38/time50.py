"""Recount visible Chromium timings, retaining every rejected response."""
from pathlib import Path
import json, hashlib, statistics, math

here = Path(__file__).resolve().parent
web = here.parents[2]
folder = web/'results/context/mass38/time50'
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def summary(rows):
    times = sorted(r['ms'] for r in rows)
    return dict(n=len(rows), accepted=sum(r['status']!='refused' for r in rows),
                maxPrior=max(r['priorCommits'] for r in rows),
                read=statistics.median(r['readingMs'] for r in rows),
                generation=statistics.median(r['generationMs'] for r in rows),
                median=statistics.median(times), p95=times[math.ceil(.95*len(rows))-1], maximum=max(times))
result = {}
visitor = None
for f in sorted(folder.glob('*VSS.json')):
    doc = json.loads(f.read_bytes())
    assert doc['script']==digest(here/'time50.mjs')
    assert doc['demo']==digest(web.parents[1]/'docs/demos.json')
    assert doc['facts']==digest(web/'cases/conversations/knowledge.jsonl')
    rows = doc['rows']
    inputs = [(r['id'],r['turn'],r['say']) for r in rows]
    if visitor is None:
        visitor = inputs
    assert len(rows)==39 and inputs==visitor and all(r['modelInvoked'] for r in rows)
    result[f.stem] = dict(file=digest(f), load=doc['load'], all=summary(rows),
        demo=summary([r for r in rows if r['id']!='knowledge']),
        knowledge=summary([r for r in rows if r['id']=='knowledge']),
        accepted=summary([r for r in rows if r['status']!='refused']))
assert len(result)==4
target = folder/'summary.json'
data = json.dumps(result,indent=2)+'\n'
if target.exists():
    assert target.read_text()==data
else:
    with target.open('x') as f:
        f.write(data)
