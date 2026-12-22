"""Pair original SOP calls with the browser composition and its typed link experiment."""
import gzip
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

stage, baseline, trial = sys.argv[1:]
root=Path(__file__).resolve().parents[3]/'results/context/decomposition90'/stage
out={}
for suite in ('controls','independent','dependent'):
    data={}
    signature=None
    for variant in ['circuits',baseline,trial]:
        path=root/variant/suite
        meta=json.loads(path.with_suffix('.json').read_bytes())
        raw=gzip.decompress(path.with_suffix('.jsonl.gz').read_bytes())
        assert meta['raw']==hashlib.sha256(raw).hexdigest()
        fields=[meta[k] for k in ('weights','cases','readings','reader','rules','grader')]
        if not signature: signature=fields
        assert fields==signature
        data[variant]=list(map(json.loads,raw.splitlines()))
    counts,benefits,risks=Counter(),Counter(),Counter()
    linked=[]
    for single,a,b in zip(data['circuits'],data[baseline],data[trial],strict=True):
        assert single['id']==a['id']==b['id']
        assert all(single[k]==a[k] for k in ('before','expected','scene','hits','clean','invoked','exact','unexpected','success'))
        assert [s['calls'] for s in single['steps']]==[s['calls'] for s in a['steps']]
        counts['reproduced']+=1
        assert a['before']==b['before'] and a['expected']==b['expected']
        for item in ('exact','success','unexpected'):
            counts[item+'Gain']+=int(not a[item] and bool(b[item]))
            counts[item+'Loss']+=int(bool(a[item]) and not b[item])
        for effect,x,y in zip(a['effects'],a['hits'],b['hits'],strict=True):
            if x and not y:risks[effect[0]]+=1
            if y and not x:benefits[effect[0]]+=1
        used=[r for r in b.get('receipts',[]) if r.get('resolution',{}).get('dependency')]
        if used or a['scene']!=b['scene']:
            deps=[dict(status=r['resolution']['dependency']['status'],circuit=r['circuit'],position=r['position']) for r in used]
            linked.append(dict(id=a['id'],reason=deps,hits=[a['hits'],b['hits']],unexpected=[a['unexpected'],b['unexpected']]))
    out[suite]=dict(counts=counts,effectsGained=benefits,effectsLost=risks,changedOrLinked=linked)
    print(suite,dict(counts),dict(benefits),dict(risks))
p=root/('links-'+baseline+'-'+trial+'.json')
data=json.dumps(out,indent=2)+'\n'
if not p.exists():p.write_text(data)
assert p.read_text()==data
