"""Diagnose the first predicted arrow on the same 65 single-edge requests.

Only report the missing decisions, without changing the frozen score. Include
rejected calls and lookups. A found label can still refer to the wrong node.
"""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import gzip, json, sys
web=Path(__file__).resolve().parents[3]
tests=(web/'cases/context/parameters79/arrow.jsonl').read_bytes()
cases=list(map(json.loads,tests.splitlines()))
for stage in sys.argv[1:]:
    dest=web/'results/context/parameters79'/stage/'off'
    meta=json.loads((dest/'arrow.json').read_bytes())
    raw=gzip.decompress((dest/'arrow.jsonl.gz').read_bytes())
    assert sha256(tests).hexdigest()==meta['fixtures'] and sha256(raw).hexdigest()==meta['raw']
    seen=Counter()
    failing=Counter()
    rows=[]
    for t,r in zip(cases,map(json.loads,raw.splitlines()),strict=True):
        assert t['id']==r['id']
        if len(t['goals'])!=1 or t['goals'][0]['action']!='arrow':continue
        goal=t['goals'][0]
        desired=['obj'+str(goal[k]+1) for k in ('target','to')]
        calls=r['calls']
        arrow=next((q['args'] for q in calls if q['type']=='tool.draw-arrow'),None)
        lookups=[q for q in r.get('receipts',[]) if q['type']=='tool.draw-find']
        nodes={node for q in lookups if q['status']=='found' and len(q.get('matches',[]))==1 for node in q['matches']}
        hits=len(set(desired)&nodes)
        if arrow is None:
            decision='missing'
            other=[q['type'] for q in calls if q['type']!='tool.draw-find']
            failing[other[0] if other else 'stop']+=1
        else:
            ends=[arrow[k] for k in ('from','to')]
            decision='right' if ends==desired else 'reversed' if ends==desired[::-1] else 'same' if ends[0]==ends[1] else 'other'
        seen[decision]+=1
        rows.append(dict(id=t['id'],expected=desired,found=sorted(nodes),hits=hits,decision=decision,
                         calls=[q['type'] for q in calls],lookups=[q['status'] for q in lookups]))
    assert len(rows)==65
    missing=Counter(str(r['hits']) for r in rows if r['decision']=='missing')
    report=dict(stage=stage,weights=meta['weights'],raw=meta['raw'],fixtures=meta['fixtures'],first=seen,
      firstInsteadOfArrow=failing,correctEndsWhenMissing=missing,rows=rows)
    reportPath=dest/'arrow-breakdown.json'
    if reportPath.exists():assert report==json.loads(reportPath.read_bytes())
    else:reportPath.write_text(json.dumps(report,indent=2)+'\n')
    print(stage,dict(seen),dict(failing),dict(missing))
