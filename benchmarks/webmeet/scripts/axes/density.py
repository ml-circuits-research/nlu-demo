"""Inspect label counts without loading a model or modifying any input."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import statistics

here=Path(__file__).resolve().parents[2]
data=here.parents[2]/'sop-llm-dataset/datasets/profiling/discovery/axes/v3'
def stats(path):
    raw=path.read_bytes()
    rows=list(map(json.loads,raw.splitlines()))
    signals=Counter(len(r['signals']) for r in rows)
    words=[len((r.get('say') or r['text']).split()) for r in rows]
    return dict(sha256=hashlib.sha256(raw).hexdigest(),turns=len(rows),wordsMedian=statistics.median(words),
                labels=sum(k*n for k,n in signals.items()),byLabelCount=dict(sorted(signals.items())))
results={kind:stats(data/kind/'train.jsonl') for kind in ('rvss','brainvss')}
results['stories']=stats(here/'cases/stories/profiling.jsonl')
print(json.dumps(results,indent=2))
