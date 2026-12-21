"""R3.3. Select by unseen patterns only. Join immutable, previously scored dev traces."""
import argparse
from collections import Counter
from contextlib import redirect_stdout
import gzip
from hashlib import sha256
from io import StringIO
import json
import os
from pathlib import Path
import runpy
import sys
from run import HERE
from data import training_groups, PIN

script=HERE.parents[4]/'wireVM-webmeet/tools/pattern-overlap.py'
def load_pattern():
    # Run the original CLI on empty streams to load its exact pattern definition.
    argv=sys.argv
    try:
        sys.argv=[str(script),os.devnull,os.devnull]
        with redirect_stdout(StringIO()):
            return runpy.run_path(str(script))['pattern']
    finally:
        sys.argv=argv

def hashed(values):
    return sha256(json.dumps(values,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()

def inventory():
    pattern=load_pattern()
    enabled=['diagram','knowledge','profiling']
    seen=set()
    counts=Counter()
    for group in training_groups(enabled,['train']):
        for row in group:
            # Fixed union over both training arms, including context visible during replay.
            seen.add(pattern(row['text']))
            counts['context' if row.get('example')=='context' else
                   'weak' if row['source'] in PIN['weak_labels'] else 'verified']+=1
    dev=[]
    for group in training_groups(enabled,['dev']):
        for r in group:
            p=pattern(r['text'])
            dev.append([r['source'],r['session'],int(r['turn']),r.get('example')=='context',
                        'seen' if p in seen else 'unseen',hashed(p)])
    return dev,dict(patternCode=sha256(script.read_bytes()).hexdigest(),training=counts,
                    distinct=len(seen),patternSet=hashed(sorted(seen)),development=hashed(dev))

def evaluate(folder,dev):
    original=json.loads((folder/'selection.json').read_bytes())
    assert original['split']=='dev' and not original['probe']
    candidates=[]
    for record in original['results']:
        path=folder/record['trace']
        assert sha256(path.read_bytes()).hexdigest()==record['traceSha256']
        stats={m:{kind:dict(n=0,solved=0) for kind in ('unseen','seen')} for m in record['counts']}
        with gzip.open(path,'rt') as f:
            for line,(source,session,turn,context,kind,_) in zip(f,dev,strict=True):
                r=json.loads(line)
                assert (source,session,turn,context)==(r['source'],r['session'],r['turn'],r.get('example')=='context')
                if context:continue
                score=stats[r['module']][kind]
                score['n']+=1
                score['solved']+=int(r['ok'])
        for m,parts in stats.items():
            for key,field in [('counts','n'),('solved','solved')]:
                assert sum(v[field] for v in parts.values())==record[key][m]
        candidates.append(dict(weights=record['weights'],traceSha256=record['traceSha256'],stats=stats))
    assert all({m:v['unseen']['n'] for m,v in c['stats'].items()}==
               {m:v['unseen']['n'] for m,v in candidates[0]['stats'].items()} for c in candidates)
    selected={}
    for m,kinds in candidates[0]['stats'].items():
        counts=[c['stats'][m]['unseen']['solved'] for c in candidates]
        selected[m]=[c['weights'] for c,n in zip(candidates,counts) if n==max(counts)] if kinds['unseen']['n'] else []
    return dict(mode=original['mode'],results=candidates,bestByModule=selected)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('folders',nargs='+',type=Path)
    args=cli.parse_args()
    dev,meta=inventory()
    output=dict(**meta,strategies=[evaluate(folder,dev) for folder in args.folders])
    args.out.mkdir(exist_ok=False)
    (args.out/'selection.json').write_text(json.dumps(output,indent=2)+'\n')
    with (args.out/'split.jsonl.gz').open('xb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',mtime=0) as f:
        for row in dev:f.write((json.dumps(row,separators=(',',':'))+'\n').encode())
    print(output)
