"""Align raw Sol addresses, original syntax and actual post-migration decisions."""
import subprocess,json,gzip
from concurrent.futures import ThreadPoolExecutor
from run import HERE
from sol import selected
from pathlib import Path
import sys

def replay(mode,destination,workers=6):
    def shard(groups):
        response=subprocess.check_output(['node','--v8-pool-size=1',HERE/'diagnose.mjs',mode],
            text=True,input=''.join(json.dumps(g)+'\n' for g in groups))
        return list(map(json.loads,response.splitlines()))
    groups=[]
    with gzip.open(HERE.parents[1]/'results/continuity/full-state'/f'sol-{mode}.jsonl.gz') as source:
        for g in selected():
            batch=[]
            for r in g:
                saved=json.loads(next(source))
                assert all(r[k]==saved[k] for k in ('session','turn','originalTurn','example','text'))
                batch.append(dict(r=r,saved=saved))
            groups.append(batch)
        assert next(source,None) is None
    with ThreadPoolExecutor(workers) as pool:
        shards=list(pool.map(shard,[groups[i::workers] for i in range(workers)]))
    rows=[r for i in range(len(groups)) for r in shards[i%workers][i//workers]]
    assert len(rows)==515
    with (destination/f'sol-{mode}.jsonl.gz').open('xb') as f,gzip.GzipFile(fileobj=f,mode='wb',mtime=0) as raw:
        for r in rows:raw.write((json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n').encode())
    print(mode,'verified',len(rows),'targets',flush=True)

if __name__=='__main__':
    dest=Path(sys.argv[1])
    dest.mkdir(exist_ok=True,parents=True)
    for m in ('toolVSS','wireVSS'):replay(m,dest)
