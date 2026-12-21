"""Recount both annotation jobs on the immutable 216 probes. Fail on duplicate completions."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[5]/'sop-llm-dataset'
work=root/'datasets/profiling/interview-v6'
groups=json.loads((root/'worlds/profiling/discovery/axes.json').read_text())
probes={sha256(s.encode()).hexdigest():(a['id'],side,1-j) for g in groups for a in g['axes']
        for k,side in [('lowExamples',-1),('highExamples',1)] for j,s in enumerate(a[k])}
assert len(probes)==216
prompts={}
for folder in ['calibration','sol-calibration']:
    entries={}
    failures=0
    totals=Counter()
    parts={}
    for path in sorted((work/folder).glob('*.jsonl')):
        for line in path.read_text().splitlines():
            row=json.loads(line)
            key=row['input']
            assert probes[key]==(row['target'],row['side'],row['example'])
            assert prompts.setdefault(key,row['systemHash'])==row['systemHash']
            if 'scores' not in row:
                failures+=1
                continue
            assert key not in entries
            entries[key]=row
            found=[s[1] for s in row['scores'] if s[0]==row['target']]
            classification=('duplicate' if len(found)>1 else 'omitted' if not found else
                            'correct' if (found[0]-3)*row['side']>0 else 'opposite')
            totals[classification]+=1
            totals['scores']+=len(row['scores'])
            totals['empty']+=int(not row['scores'])
            for part in ['high' if row['side']>0 else 'low',
                         'A' if (row['target'] in row['positiveFirst'])==(row['side']==1) else 'B']:
                parts.setdefault(part,Counter())[classification]+=1
    report=dict(completed=len(entries),failedAttempts=failures,missing=len(probes)-len(entries),totals=totals,parts=parts)
    print(folder,json.dumps(report))
    if '--save' in sys.argv and len(entries)==len(probes):
        with (work/folder/'summary.json').open('x') as f:json.dump(report,f,indent=2);f.write('\n')
