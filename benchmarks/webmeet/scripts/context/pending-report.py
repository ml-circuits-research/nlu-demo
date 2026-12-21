"""Recount first choices on every shard, including failures and omissions."""
from collections import Counter
from pathlib import Path
import json
import sys

folder=Path(sys.argv[1])
rows=[json.loads(line) for f in sorted(folder.glob('part-*.jsonl')) for line in f.read_bytes().splitlines()]
assert len(rows)==756 and len(set((r['id'],r['variant'],r['depth']) for r in rows))==756
assert len({(r['mode'],r['weights'],r['code']) for r in rows})==1
people=sorted({r['id'] for r in rows})
assert len(people)==108
summary={k:rows[0][k] for k in ('mode','weights','code')}
cells={}
for depth in (0,4,5,9,14):
    for variant in ['intact']+(['reversed','withoutHistory'] if depth==5 else []):
        group=[r for r in rows if r['depth']==depth and r['variant']==variant]
        assert sorted(r['id'] for r in group)==people
        cells[f'{depth+1}-{variant}']={r['id']:r for r in group}
summary['counts']={k:Counter(r['outcome'] for r in v.values()) for k,v in cells.items()}
summary['differences']={}
for key,group in cells.items():
    a='6-intact' if key.endswith(('reversed','withoutHistory')) else '1-intact'
    ref=cells[a]
    assert all(r['input']==ref[i]['input'] and r['axis']==ref[i]['axis'] for i,r in group.items())
    gains=sum(r['outcome']=='open' and ref[i]['outcome']!='open' for i,r in group.items())
    losses=sum(r['outcome']!='open' and ref[i]['outcome']=='open' for i,r in group.items())
    changed=sum(r.get('first')!=ref[i].get('first') for i,r in group.items()) if a=='6-intact' else None
    summary['differences'][key]=dict(reference=a,gains=gains,losses=losses,firstChoiceChanges=changed)
with (folder/'summary.json').open('x') as f:json.dump(summary,f,indent=2);f.write('\n')
print(summary['counts'])
