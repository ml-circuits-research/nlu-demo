"""Public development evidence only. Never score an incomplete conversation as a pass."""
from pathlib import Path
import json,hashlib,sys
from collections import Counter
base=Path(__file__).resolve().parents[3]/'results/context'
dest=base/'mass38'
dest.mkdir(exist_ok=True)
read=lambda p:json.loads(p.read_bytes())
rows=lambda p:list(map(json.loads,p.read_bytes().splitlines()))
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def report(mode,stage):
    key=mode+'-mass38-'+stage+'-731'
    folder=base/'stories35/controls'/key
    if stage=='parent':
        key=mode+'-input4-'+('sum' if mode=='toolVSS' else 'copied')
        folder=base/'exchanges'/key
    d=rows(folder/'diagram.jsonl')
    k=rows(folder/'knowledge.jsonl')
    t=rows(folder/'interruptions.jsonl')
    assert len(d)==300 and len(k)==246 and len(t)==108
    assert len({v['weights'] for v in d+k+t})==1
    groups={}
    for r in d:
        row=groups.setdefault(r['group'],[0,0])
        row[0]+=int(r['pass']);row[1]+=1
    cnt=Counter()
    for r in t:
        a=r['reply']
        if not a or not a['invoked'] or a['error'] or not a['score']:cnt['unscored']+=1
        elif ((a['score']>3)-(a['score']<3))==r['expected']:cnt['right']+=1
        else:cnt['wrongOrNeutral']+=1
    knowledge=next(iter(read(folder/'knowledge.json').values()))
    stats=dict(key=key,mode=mode,weights=d[0]['weights'],groups=groups,diagram=sum(r['pass'] for r in d),
               knowledge=knowledge['complete'],profile=cnt,raw={str(p.relative_to(base)):sha(p) for p in folder.glob('*.jsonl')})
    if stage!='parent':
        path=base/'stories35/runs'/key/'summary.json'
        v=read(path)
        assert v['weights']==stats['weights']
        stats.update(own=v['own'],prepared=v['prepared'])
        stats['raw'][str(path.relative_to(base))]=sha(path)
    return stats
for stage in sys.argv[1:]:
    a=[report(m,stage) for m in ['toolVSS','wireVSS']]
    p=dest/(stage+'.json')
    if p.exists():assert read(p)==a
    else:
        with p.open('x') as f:json.dump(a,f,indent=2);f.write('\n')
    for r in a:print(r['key'],r['diagram'],r['knowledge'],dict(r['profile']),r.get('own',{}).get('turns',{}).get('exact'))
