"""Pair immutable grades when a receipt holds a nested target or two endpoints.

The historic compare.py expected a flat guessed field. Preserve those files
and every grade. Surface nested lookup evidence rather than imputing a guess
for a receipt that omitted it.
"""
from collections import Counter
from hashlib import sha256
import gzip
import json
from pathlib import Path
import statistics
import sys

root = Path(__file__).resolve().parents[3]
results = root / 'results/context/parameters79'
stage, setting, suite, reference = sys.argv[1:]
fixtures = (root / 'cases/context/parameters79' / (suite + '.jsonl')).read_bytes()
ids = [json.loads(line)['id'] for line in fixtures.splitlines()]


def load(model, rules):
    stem = results / model / rules / suite
    m = json.loads(stem.with_suffix('.json').read_bytes())
    raw = gzip.decompress(stem.with_suffix('.jsonl.gz').read_bytes())
    assert sha256(raw).hexdigest() == m['raw']
    assert sha256(fixtures).hexdigest() == m['fixtures']
    data = list(map(json.loads, raw.splitlines()))
    assert [r['id'] for r in data] == ids
    assert sum(t['result']['exact'] for t in data) == m['exact']
    assert sum(sum(t['result']['hits']) for t in data) == m['succeeded']
    return m, data


base, prior = load(reference, 'off')
current, candidate = load(stage, setting)
for k in ('readerId', 'fixtures', 'grader', 'script', 'mode', 'requested', 'messages'):
    assert base[k] == current[k], k
if reference == stage:
    assert base['weights'] == current['weights'] and base['options'] == current['options']
    assert all(x.get('input') == y.get('input') for x, y in zip(prior, candidate, strict=True))


def receipt_counts(rows):
    stats = Counter()
    for r in rows:
        for t in r.get('receipts', []):
            x = t.get('resolution')
            if not x:
                continue
            stats[x['rule'] + '/' + x['decision']] += 1
            stats['explicitGuess/' + str(x.get('guessed', 'unstated'))] += 1
            for k, end in (x.get('endpoints') or {}).items():
                stats[k + '/status/' + end.get('result', {}).get('status', 'unstated')] += 1
                stats[k + '/guess/' + str(end.get('result', {}).get('guessed', 'unstated'))] += 1
            for k in ['orientation', 'parameter', 'target']:
                v = x.get(k)
                if v:
                    stats[k + '/guess/' + str(v.get('resolution', v).get('guessed', 'unstated'))] += 1
    return stats


def latency(rows):
    v = sorted(r['elapsed'] for r in rows if r.get('elapsed'))
    return dict(n=len(v), medianMs=round(statistics.median(v), 2), p95Ms=round(v[(95*len(v)-1)//100], 2))


def count(pairs):
    out = Counter()
    for a, b in pairs:
        x, y = a['result'], b['result']
        assert len(x['hits']) == len(y['hits'])
        out.update(n=1, requested=len(x['hits']), before=sum(x['hits']), after=sum(y['hits']),
                   fullBefore=int(x['exact']), fullAfter=int(y['exact']),
                   gained=int(not x['exact'] and y['exact']), lost=int(x['exact'] and not y['exact']),
                   extraBefore=int(bool(x['extra'])), extraAfter=int(bool(y['extra'])),
                   wrongBefore=int(bool(x['wrong'])), wrongAfter=int(bool(y['wrong'])),
                   askedBefore=int(x['asked']), askedAfter=int(y['asked']),
                   clarificationBefore=int(x['clarified']), clarificationAfter=int(y['clarified']),
                   withoutRequestBefore=int(not x['hits'] and x['changed']),
                   withoutRequestAfter=int(not y['hits'] and y['changed']))
    return out


pairs = list(zip(prior, candidate, strict=True))
groups = {k:count(p for p in pairs if p[0]['category'] == k) for k in sorted({r['category'] for r in prior})}
summary = dict(stage=stage, reference=reference, suite=suite, flags=setting, before=base['raw'], after=current['raw'],
               all=count(pairs), groups=groups, receipts=receipt_counts(candidate),
               gained=[b['id'] for a,b in pairs if b['result']['exact'] and not a['result']['exact']],
               lost=[a['id'] for a,b in pairs if a['result']['exact'] and not b['result']['exact']],
               concurrentCpu=dict(before=latency(prior), after=latency(candidate)))
path = results / stage / setting / (suite + '-typed-against-' + reference + '-off.json')
if path.exists():
    assert json.loads(path.read_bytes()) == summary
else:
    path.write_text(json.dumps(summary, indent=2)+'\n')
print(suite, *(f'{k}={v}' for k,v in summary['all'].items()))
