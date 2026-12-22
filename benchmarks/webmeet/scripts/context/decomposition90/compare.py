"""Compare paired final states, individual effects and rejected subrequests.

Reads only the pinned, already executed logs. No prediction or model selection.
"""
from collections import Counter, defaultdict
from hashlib import sha256
import gzip
import json
from pathlib import Path
from statistics import median, quantiles
import sys

stage, *other = sys.argv[1:]
candidates = other or ['circuits', 'oracle']
root = Path(__file__).resolve().parents[3] / 'results/context/decomposition90' / stage
result = {}
for suite in ('controls', 'independent', 'dependent'):
    data = {}
    source = None
    output = result[suite] = {}
    for name in ['whole'] + candidates:
        base = root / name / suite
        raw = gzip.decompress(base.with_suffix('.jsonl.gz').read_bytes())
        meta = json.loads(base.with_suffix('.json').read_text())
        assert sha256(raw).hexdigest() == meta['raw']
        same = {k: meta[k] for k in ('stage','suite','weights','cases','reader','readings','rules','grader','runner')}
        if source is None:
            source = same
        assert same == source
        items = [json.loads(line) for line in raw.splitlines()]
        data[name] = items
        baseline = data['whole']
        assert len(items) == len(baseline) == meta['n'] == len({r['id'] for r in items})
        values, rates, split, errors = defaultdict(Counter), defaultdict(Counter), Counter(), Counter()
        paired = {}
        for key, check in {
            'exact':lambda r: r['invoked'] and r['exact'],
            'success':lambda r: r['success'],
            'unexpected':lambda r: bool(r['unexpected']),
            'failed_or_partial':lambda r: not r['clean'],
        }.items():
            dx = Counter((bool(check(a)),bool(check(b))) for a,b in zip(baseline,items))
            paired[key] = dict(gained=dx[False,True],lost=dx[True,False],both=dx[True,True],neither=dx[False,False])
        for left, row in zip(baseline,items):
            assert all(left[k]==row[k] for k in ('id','effects','before','expected'))
            k, n = len(row['effects']),len(row['steps'])
            if row.get('failure'):
                errors[row['failure']] += 1
            else:
                split['few' if n < max(k,1) else 'many' if n > max(k,1) else 'same'] += 1
            for group in ['all',str(k),row.get('relation')]:
                if group is None:
                    continue
                values[group].update(messages=1, exact=int(row['exact'] and row['invoked']),
                    success=int(row['success']),extra=int(bool(row['unexpected'])),
                    affected=int(row['changed']),partial=int(not row['clean']),
                    achieved=sum(row['hits']),requested=len(row['hits']),runs=n)
            for effect,a,b in zip(row['effects'],left['hits'],row['hits'],strict=True):
                rates[effect[0]].update(n=1,hit=int(b),gained=int(b and not a),lost=int(a and not b))
        ms = [r['ms'] for r in items]
        out = dict(raw=meta['raw'],paired=paired,count=split,errors=errors,byGroup=values,byEffect=rates,
            timeMs=dict(median=round(median(ms),2),p90=round(quantiles(ms,n=10,method='inclusive')[8],2)),
            decisions=sum(step['decisions'] for r in items for step in r['steps']))
        output[name]=out
        print(suite,name,dict(values['all']),'paired',paired['success'],'ms',out['timeMs'])
dest = root / ('paired-'+'-'.join(candidates)+'.json')
text = json.dumps(result,ensure_ascii=False,indent=2,sort_keys=True)+'\n'
if dest.exists():
    assert dest.read_text()==text
else:
    with dest.open('x') as f:
        f.write(text)
