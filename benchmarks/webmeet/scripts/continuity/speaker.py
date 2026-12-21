"""R3.1. Count distinct requests addressing a field of the speaker in the actual world."""
import csv,gzip,json,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from itertools import islice
from pathlib import Path
from collections import Counter
from run import HERE
from data import ROOT, PIN, training_groups
from sol import selected

def selection(split,stats):
    groups = selected() if split=='sol' else training_groups(['diagram','profiling','knowledge'], [split])
    for group in groups:
        if group[0]['source'] in PIN['weak_labels']:continue
        stats['allTargets']+=sum(t['example']!='context' if 'example' in t else 1 for t in group)
        if any('tool.dialog-' in t['calls'] or 'tool.frame-' in t['calls'] for t in group):
            yield group

def request(child,batch):
    print(json.dumps(batch,separators=(',',':')),file=child.stdin,flush=True)
    return json.loads(child.stdout.readline())

def count(folder,workers):
    fields=[s.split()[0].split('.')[1] for s in (ROOT/'worlds/profiling/editor/conversation.sop').read_text().splitlines()
            if s.startswith('@field.') and ' dialog.predicate ' in s]
    assert len(fields)==15
    summary={}
    with ExitStack() as stack, ThreadPoolExecutor(workers) as pool:
        children=[stack.enter_context(subprocess.Popen(['node','--v8-pool-size=1',HERE/'speaker.mjs'],
            text=True,stdin=subprocess.PIPE,stdout=subprocess.PIPE)) for _ in range(workers)]
        for split in ('sol','dev','train'):
            stats=Counter()
            results = {k:Counter(dict.fromkeys(fields,0)) for k in ('addressed','journalWrites','asked')}
            stream=selection(split,stats)
            with (folder/f'{split}.csv.gz').open('xb') as f,gzip.GzipFile(fileobj=f,mode='wb',mtime=0) as log:
                log.write(b'source,session,turn,addressed,journalWrites,asked\n')
                while True:
                    requests=[]
                    for child in children:
                        batch=list(islice(stream,128))
                        if batch:requests.append(pool.submit(request,child,batch))
                    if not requests:break
                    for job in requests:
                        for source,session,turn,*parts in job.result():
                            stats['speakerTargets']+=1
                            for counts,items in zip(results.values(),parts,strict=True):
                                assert set(items)<=set(fields),items
                                counts.update(items)
                            assert not any(',' in s for s in [source,session])
                            log.write((','.join([source,session,str(turn),*[' '.join(x) for x in parts]])+'\n').encode())
            summary[split]=dict(stats=stats,**results)
            print(split,dict(stats),flush=True)
        for child in children:
            child.stdin.close()
            assert child.wait()==0
    (folder/'counts.json').write_text(json.dumps(summary,indent=2)+'\n')

if __name__=='__main__':
    folder=Path(sys.argv[1])
    folder.mkdir(exist_ok=False)
    count(folder,8)
