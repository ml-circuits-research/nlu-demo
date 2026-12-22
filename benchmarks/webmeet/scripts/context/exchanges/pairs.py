"""Select all two-turn generated drawing sessions in the existing development split."""
from pathlib import Path
import csv,json,hashlib,gzip,sys,collections
root=Path(__file__).resolve().parents[3]
folder=root.parents[2]/'sop-llm-dataset/datasets/diagram/assistant/editor-circuits-v1/generated/dev'
files={}
rows=[]
for f in sorted(folder.glob('*.csv.gz')):
    files[f.name]=hashlib.sha256(f.read_bytes()).hexdigest()
    with gzip.open(f,'rt',newline='') as stream:rows.extend(csv.DictReader(stream))
groups=[]
for t in sorted(rows,key=lambda x:int(x['order'])):
    assert t['split']=='dev' and t['source']=='generated'
    if t['turn']=='0':groups.append([])
    group=groups[-1]
    assert int(t['turn'])==len(group)
    assert not group or group[0]['session']==t['session']
    group.append(t)
pairs=[]
for g in groups:
    ops=[op for t in g for op in t['calls'].split() if op.startswith('tool.')]
    if len(g)==2 and ops and all(op.startswith('tool.draw-') for op in ops):
        pairs.append(dict(first=g[0]['order'],turns=g))
text=''.join(json.dumps(p,ensure_ascii=False,separators=(',',':'))+'\n' for p in pairs)
out=root/'cases/context/exchanges/drawing-pairs.jsonl'
if '--check' in sys.argv:assert out.read_text()==text
else:
    with out.open('x') as f:f.write(text)
print(files,len(pairs),hashlib.sha256(text.encode()).hexdigest())
print(collections.Counter(g['turns'][0]['calls'].split()[1] for g in pairs))
