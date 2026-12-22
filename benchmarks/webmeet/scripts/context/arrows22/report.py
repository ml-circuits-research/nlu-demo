"""Recount typed predictions and strict scene outcomes. Never called by inference."""
from collections import Counter
from pathlib import Path
from hashlib import sha256
import json
import sys

base=Path(__file__).resolve().parents[3]
root=base/'results/context/arrows22'
sha=lambda path:sha256(path.read_bytes()).hexdigest()
reader=json.loads((root/'reader.json').read_bytes())
assert reader['designHash']==sha(base/'cases/context/arrows22/design.json')
assert len(reader['readings'])==48 and all(r['syntax'] for r in reader['readings'])
summary={}
text=['# Do the endpoints follow the names?', '',
      '[Predeclared design](../../../scripts/context/arrows22/plan.md) · [Requests](../../../cases/context/arrows22/design.json) · [Jobs](jobs.txt) · [Readings](reader.json) · [All counts](counts.json)', '',
      'Visible development. One joint policy chooses every operation, argument and stop. Out of 84 requests per archive, Arrow counts the first completed arrow proposal even if later rejected. Same node is an attempted loop. Pair ignores direction. Ordered requires the exact source and destination. Scene requires the complete directed effect without unrelated scene changes. No credit for a missing call.', '',
      '| Archive | Arrow | Same node | Pair | Ordered | Scene |',
      '|---|---:|---:|---:|---:|---:|']
paired=['','## Matched outcomes','',
        'Each cell counts forms out of twelve. Base is the original scene. The other cells require **both** the base and its named variant to be correct. The last row group counts each condition separately. Predictions sharing a form are correlated.','',
        '| Archive | Base | Reverse | New destination | Swap board labels | Storage order | Only two | Substitute names |',
        '|---|---:|---:|---:|---:|---:|---:|---:|']
separate=['','## Each condition separately','',*paired[-2:]]
stable=['','## Unchanged IDs despite a change in the request or board','',
        'Identical ordered endpoint IDs among forms where both runs proposed an arrow. Each change below requires a different answer. This is a diagnostic, not an accuracy score.','',
        '| Archive | Reverse | New destination | Swap board labels |','|---|---:|---:|---:|']
keys=['base','reverse','dest','swap','order','two','names']
for file in sorted(root.glob('*.jsonl')):
    name=file.stem
    rows=list(map(json.loads,file.read_bytes().splitlines()))
    assert len(rows)==84 and all(r['id']==name and r['readerFile']==sha(root/'reader.json') for r in rows)
    counts=Counter()
    same=Counter()
    pairs=Counter()
    usable=Counter()
    by={}
    for r in rows:
        a=next((c['args'] for c in r['calls'] if c['type']=='tool.draw-arrow'),None)
        ptr=(a['from'],a['to']) if a else None
        goal=(r['from'],r['to'])
        counts['arrow']+=bool(a)
        counts['loop']+=bool(a and ptr[0]==ptr[1])
        counts['pair']+=bool(a and set(ptr)==set(goal))
        counts['ordered']+=ptr==goal
        counts['scene']+=r['pass']
        counts[r['key']]+=r['pass']
        by[r['i'],r['key']]=(ptr,r['pass'])
    for i in range(12):
        a,passed=by[i,'base']
        for k in keys:
            b,ok=by[i,k]
            pairs[k]+=passed and ok
            if a and b:
                usable[k]+=1
                same[k]+=a==b
    summary[name]=dict(trace=sha(file),counts=counts,both=pairs,same=same,available=usable)
    text.append('| ['+name+']('+file.name+') | '+' | '.join(str(counts[k]) for k in ['arrow','loop','pair','ordered','scene'])+' |')
    for table,bucket in [(paired,pairs),(separate,counts)]:
        table.append('| '+name+' | '+' | '.join(str(bucket[k]) for k in keys)+' |')
    stable.append('| '+name+' | '+' | '.join(f'{same[k]}/{usable[k]}' for k in keys[1:4])+' |')
assert len(summary)==8
for key,value in [('README.md','\n'.join(text+paired+separate+stable)+'\n'),('counts.json',json.dumps(summary,indent=2)+'\n')]:
    if '--check' in sys.argv:assert (root/key).read_text()==value
    else:
        with (root/key).open('x') as stream:stream.write(value)
