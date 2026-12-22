"""Report first, follow-up and both effects on the full registered drawing pairs."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json,sys
root=Path(__file__).resolve().parents[3]
folder=root/'results/context/exchanges'
data=root/'cases/context/exchanges/drawing-pairs.jsonl'
read=lambda f:list(map(json.loads,f.read_bytes().splitlines()))
sha=lambda f:sha256(f.read_bytes()).hexdigest()
cases=read(data)
def count(file):
    meta=json.loads((folder/file.stem/'training.json').read_bytes())
    counters={'tool.draw-select':Counter(),'tool.draw-ask-link':Counter()}
    for r,s in zip(read(file),cases,strict=True):
        assert r['weights']==meta['sha256'] and r['cases']==sha(data)
        assert r['first']==s['first'] and r['script']==sha(Path(__file__).with_name('pairs.mjs'))
        first,second=r['turns']
        k=first['expectedCalls'][0]['type']
        assert k==s['turns'][0]['calls'].split()[1]
        assert [t['text'] for t in r['turns']]==[t['text'] for t in s['turns']]
        c=counters[k]
        c['total']+=1
        c['first']+=first['ok']
        c['second']+=second['ok']
        c['both']+=first['ok'] and second['ok']
        c['refusals']+=sum(bool(t['error']) for t in r['turns'])
    assert [c['total'] for c in counters.values()]==[200,24]
    return dict(archive=meta['sha256'],sha256=sha(file),counts=counters)
files=[folder/'pairs'/f'{m}-input{i}-{suffix}.jsonl' for m,suffix in [('toolVSS','sum'),('wireVSS','copied')] for i in (1,5,4)]
results={}
for f in files:
    if '--partial' in sys.argv and (not f.exists() or len(f.read_bytes().splitlines())!=224):continue
    results[f.stem]=count(f)
    print(f.stem,[x['both'] for x in results[f.stem]['counts'].values()])
if '--partial' not in sys.argv:
    file=folder/'pairs/counts.json'
    text=json.dumps(results,indent=2)+'\n'
    if '--check' in sys.argv:assert file.read_text()==text
    else:
        with file.open('x') as f:f.write(text)
