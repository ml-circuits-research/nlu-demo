"""Recount original and perturbed messages paired by ID, with no rescoring."""
from collections import Counter
import gzip
from hashlib import sha256
import json
from pathlib import Path
import sys

web = Path(__file__).resolve().parents[3]
root = web/'results/context'
stage = sys.argv[1]
folder = root/'stability97'/stage
models = ('boundary92', 'goals95')
suites = ('independent', 'dependent', 'controls')
variants = ('original', 'rekey', 'rotate', 'aliases')
proof = {}
logs = {}
keys = []
sources = {}


def load(prefix):
    m = json.loads(prefix.with_suffix('.json').read_bytes())
    body = gzip.decompress(prefix.with_suffix('.jsonl.gz').read_bytes())
    assert m['raw'] == sha256(body).hexdigest()
    data = list(map(json.loads, body.splitlines()))
    assert len(data) == m['n'] == 100
    assert sum(r['success'] for r in data) == m['success']
    sources[str(prefix.relative_to(root))] = dict(raw=m['raw'], cases=m['cases'], weights=m['weights'])
    return {t['id']:t for t in data}


def calls(t):
    return [step['calls'] for step in t['steps']]


for model in models:
    logs[model] = {v:{} for v in variants}
    for suite in suites:
        base = load(root/'decomposition90'/stage/model/suite)
        for v in variants:
            cohort = load(folder/model/(suite+'-'+v))
            assert list(base) == list(cohort)
            for name, r in cohort.items():
                assert r['success'] == bool(r['clean'] and r['exact'])
                if v == 'original':
                    t = base[name]
                    assert t['before'] == r['before'] and t['expected'] == r['expected']
                    assert t['scene'] == r['scene'] and t['success'] == r['success']
                    assert calls(t) == calls(r)
                assert name not in logs[model][v]
                logs[model][v][name] = dict(ok=r['success'], hits=r['hits'], unexpected=r['unexpected'],
                    invoked=r['invoked'], clean=r['clean'])
    if not keys:
        keys = list(logs[model]['original'])
    assert keys == list(logs[model]['original']) and len(keys) == 300

assert len({e['weights'] for e in sources.values()}) == 1
assert all(len({sources['stability97/'+stage+'/'+m+'/'+s+'-'+v]['cases'] for m in models}) == 1
           for s in suites for v in variants)


def outcome(model,k,v='original'):
    return logs[model][v][k]['ok']


def group(ids):
    report = {}
    for model in models:
        before = {k for k in ids if outcome(model,k)}
        byTrial = {}
        for v in variants:
            new = {k for k in ids if outcome(model,k,v)}
            byTrial[v] = dict(n=len(ids), correct=len(new), retained=len(new & before),
                gained=sorted(new - before), lost=sorted(before - new),
                completeEffects=sum(sum(logs[model][v][k]['hits']) for k in ids),
                extra=sum(bool(logs[model][v][k]['unexpected']) for k in ids),
                noInvocation=sum(not logs[model][v][k]['invoked'] for k in ids))
        stable = [k for k in sorted(before) if all(outcome(model,k,v) for v in variants)]
        report[model] = dict(trials=byTrial, robust=len(stable), robustIDs=stable)
    return report


both = {k for k in keys if outcome(models[0],k) and outcome(models[1],k)}
lost = {k for k in keys if outcome(models[0],k) and not outcome(models[1],k)}
new = {k for k in keys if outcome(models[1],k) and not outcome(models[0],k)}
result = dict(stage=stage, archive=sources, script=sha256(Path(__file__).read_bytes()).hexdigest(),
              rerun=dict(messages=len(keys), variants=list(models), identicalCallsAndScene=True),
              all=group(keys), common=group(both), lostByNewGate=group(lost), gainedByNewGate=group(new),
              perSuite={s:group([k for k in keys if k.startswith(s+'-')]) for s in suites})
for label in ('all', 'lostByNewGate','gainedByNewGate'):
    for model, data in result[label].items():
        print(label, model, *(data['trials'][v]['correct'] for v in variants), 'all', data['robust'])
dest=folder/'paired.json'
data=json.dumps(result,indent=2)+'\n'
if dest.exists():
    assert dest.read_text()==data
else:
    with dest.open('x') as stream:
        stream.write(data)
