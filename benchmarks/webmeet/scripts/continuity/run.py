"""Replay whole sessions in order, with private state per strategy and session."""
from pathlib import Path
import argparse, gzip, json, subprocess, sys
from queue import SimpleQueue
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from contextlib import ExitStack
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parents[4]/'wireVM-webmeet/models/common/training'))
from data import PIN,groups,extras

def generated():
    for group in groups(['test']):
        if group[0]['source'] not in PIN['weak_labels']:
            yield group

def evaluate(output,panel,sessions,mode,workers):
    slots=SimpleQueue()
    def predict(session):
        proc=slots.get()
        try:
            print(json.dumps(session),file=proc.stdin,flush=True)
            return json.loads(proc.stdout.readline())
        finally:
            slots.put(proc)
    counts=Counter()
    hits=Counter()
    restored=Counter()
    with ExitStack() as stack:
        pool=[]
        for _ in range(workers):
            p=stack.enter_context(subprocess.Popen(['node','--v8-pool-size=1',HERE/'replay.mjs',mode],
                stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True))
            pool.append(p)
            slots.put(p)
        dest=output/f'{panel}-{mode}.jsonl.gz'
        with dest.open('xb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',mtime=0) as log,ThreadPoolExecutor(workers) as exe:
            for i,rows in enumerate(exe.map(predict,sessions)):
                for r in rows:
                    log.write((json.dumps(r,separators=(',',':'),ensure_ascii=False)+'\n').encode())
                    if r.get('example')=='context':continue
                    label=r['domain']
                    counts[label]+=1
                    hits[label]+=r['ok']
                    if 'prepared' in r:restored[label]+=r['prepared']['ok']
                if i%500==0:print(mode,i,len(sessions),dict(counts),flush=True)
        for p in pool:
            p.stdin.close()
            assert p.wait()==0
    assert counts=={'generated':{'draw':14959,'dialog':14013},'sol':{'sol':515},'paired':{'paired':240},'supplements':{'identity':780,'implicit':180,'knowledge':339,'paired':93}}[panel]
    print(mode,dict(counts),dict(hits),dict(restored),flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('panel',choices=['generated','sol','paired','supplements'])
    parser.add_argument('output',type=Path)
    parser.add_argument('--workers',type=int,default=8)
    a=parser.parse_args()
    a.output.mkdir(exist_ok=True,parents=True)
    if a.panel=='generated':
        sessions=list(generated())
    elif a.panel=='supplements':
        sessions=[session for name in PIN['supplements'] for session in extras(name,['test'])]
    elif a.panel=='paired':
        sessions=list(map(json.loads,(HERE.parents[1]/'cases/continuity/paired.jsonl').read_text().splitlines()))
        assert len(sessions)==240 and all(len(g['texts'])==12 for g in sessions)
    else:
        from sol import selected
        sessions=list(selected())
        assert len(sessions)==152
    for mode in ('toolVSS','wireVSS'):
        evaluate(a.output,a.panel,sessions,mode,a.workers)
