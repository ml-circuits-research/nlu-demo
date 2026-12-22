"""Count changes on identical visible six-node scenes with the full menu."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys

repo = Path(__file__).resolve().parents[2]
folder = repo/'results/context/clutter/joint-v1'
models = repo.parents[2]/'wireVM-webmeet/models'
hashfile = lambda path:sha256(path.read_bytes()).hexdigest()
cases = repo/'cases/context/clutter/requests.jsonl'
cache = folder.parent/'reader.jsonl'
code = Path(__file__).with_suffix('.mjs')
reference = list(map(json.loads,cases.read_bytes().splitlines()))
readings = list(map(json.loads,cache.read_bytes().splitlines()))
assert len(readings)==len(reference)==300

def load(candidate):
    log=folder/(candidate+'.jsonl')
    rows=list(map(json.loads,log.read_bytes().splitlines()))
    first=rows[0]
    archive=models/first['mode']/'weights/candidates'/first['family']/(candidate+'.zip')
    assert len(rows)==300
    fixed=dict(weights=hashfile(archive),script=hashfile(code),casesSha256=hashfile(cases),
               cacheSha256=hashfile(cache),candidate=candidate,fixtureSha256=hashfile(code.with_name('clutter.mjs')),
               deltaSha256=hashfile(code.with_name('boards.mjs')))
    for row,c,reading in zip(rows,reference,readings,strict=True):
        assert all(row[k]==v for k,v in fixed.items())
        assert row['id']==c['id']==reading['id'] and row['group']==c['group']
        assert row['syntax']==reading['syntaxSha256'] and row['caseSha256']==reading['caseSha256']
        assert row['invoked']==(reading['readerError'] is None)
        assert not row['effect'] or row['accepted'] and row['invoked']
        assert row['pass']==(row['effect'] and not row['profileChanged'] and not row['pending'] and row['decisions']<=20)
    return rows,dict(log=log.name,sha256=hashfile(log),**fixed)

name,job=sys.argv[1:3]
assert job.startswith('gpu-')
control=name.split('-')[0]+'-interleaved-'+('copied' if name.startswith('wireVSS') else 'sum')
a,baseline=load(control)
b,current=load(name)
panels={}
for group in ['all',*sorted({r['group'] for r in reference})]:
    subset=[(x,y) for x,y in zip(a,b,strict=True) if group=='all' or x['group']==group]
    assert len(subset)==(300 if group=='all' else 50)
    counts=Counter()
    for x,y in subset:
        for k in ('id','before','syntax','cacheSha256','caseSha256','mode','reusePrefix'):
            assert x[k]==y[k]
        counts.update(attempts=1,originalMatch=int(y['effect']),exact=int(y['pass']),control=int(x['pass']),
                      won=int(y['pass'] and not x['pass']),lost=int(x['pass'] and not y['pass']),
                      differentCalls=int(x['calls']!=y['calls']),errors=int(bool(y['error'])),
                      observationChange=int(bool(y.get('profileChanged'))),over20=int(y['decisions']>20),
                      differentFirstType=int([c['type'] for c in x['calls'][:1]]!=[c['type'] for c in y['calls'][:1]]))
    assert counts['control']+counts['won']-counts['lost']==counts['exact']
    panels[group]=counts
report=dict(job=job,control=baseline,candidate=current,panels=panels,errors=Counter(r['error'] for r in b if r['error']))
payload=json.dumps(report,indent=2,sort_keys=True)+'\n'
file=folder/(name+'.json')
if '--check' in sys.argv:assert file.read_text()==payload
else:
    with file.open('x') as f:f.write(payload)
    print(name,{k:v['exact'] for k,v in panels.items()},dict(panels['all']))
