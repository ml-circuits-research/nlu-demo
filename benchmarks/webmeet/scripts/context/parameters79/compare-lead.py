"""Pair the closed and open variants of the developer drawing panel by ID."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import sys, json, gzip
base = Path(__file__).resolve().parents[3]/'results/context'
for stage in sys.argv[1:]:
    out = base/'parameters79'/stage/'open-question'
    info = json.loads((out/'lead.json').read_bytes())
    raw = gzip.decompress((out/'lead.jsonl.gz').read_bytes())
    baseline = (base/f'stories35/controls/wireVSS-mass38-{stage}-731/diagram.jsonl').read_bytes()
    assert sha256(raw).hexdigest() == info['raw']
    pairs = list(zip(map(json.loads,baseline.splitlines()),map(json.loads,raw.splitlines()),strict=True))
    assert len(pairs)==300
    for a,b in pairs:
        assert a['weights']==info['weights'] and a['casesSha256']==info['casesSha256']
        assert a['fixtureSha256']==info['fixtureSha256'] and a['deltaSha256']==info['deltaSha256']
        assert all(a[k]==b[k] for k in ('id','group','before')) and a['invoked'] and b['invoked']
    def tally(index):
        return {k:sum(bool(p[index][k]) for p in pairs) for k in ('pass','effect','profileChanged','pending','error')}
    gained=[b['id'] for a,b in pairs if not a['pass'] and b['pass']]
    lost=[b['id'] for a,b in pairs if a['pass'] and not b['pass']]
    changes=Counter(b['group'] for a,b in pairs if b['scores'])
    report=dict(stage=stage,weights=info['weights'],closedRaw=sha256(baseline).hexdigest(),openRaw=info['raw'],
        total=len(pairs),closed=tally(0),opened=tally(1),sameCalls=sum(a['calls']==b['calls'] for a,b in pairs),
        gained=gained,lost=lost,scoresByGroup=changes)
    target=out/'paired.json'
    if target.exists():assert report==json.loads(target.read_bytes())
    else:target.write_text(json.dumps(report,indent=2)+'\n')
    print(stage,report['closed'],report['opened'],len(gained),len(lost),report['sameCalls'],changes)
