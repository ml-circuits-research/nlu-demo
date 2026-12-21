"""Compare exported policies on identical development histories with strict effect grading."""
import argparse,gzip,json,subprocess
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from run import HERE
from data import training_groups

def replay(mode,archive,out,sessions,workers):
    digest=sha256(archive.read_bytes()).hexdigest()
    def score(shard):
        inputs=''.join(json.dumps(session)+'\n' for session in shard)
        output=subprocess.check_output(['node','--v8-pool-size=1',HERE/'development.mjs',mode,archive,digest],
                                       input=inputs,text=True)
        return list(map(json.loads,output.splitlines()))
    with ThreadPoolExecutor(workers) as pool:
        results=list(pool.map(score,[sessions[i::workers] for i in range(workers)]))
    counts=Counter()
    solved=Counter()
    records=out/(digest+'.jsonl.gz')
    with records.open('xb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',mtime=0) as f:
        for i,session in enumerate(sessions):
            rows=results[i%workers][i//workers]
            for r,original in zip(rows,session,strict=True):
                assert (r['source'],r['session'],r['turn'])==(original['source'],original['session'],int(original['turn']))
                f.write((json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n').encode())
                if r.get('example')=='context':continue
                counts[r['module']]+=1
                solved[r['module']]+=r['ok']
    return dict(weights=digest,file=archive.name,trace=records.name,
                traceSha256=sha256(records.read_bytes()).hexdigest(),counts=dict(counts),
                solved={k:solved[k] for k in counts})

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('mode',choices=['wireVSS','toolVSS'])
    cli.add_argument('output',type=Path)
    cli.add_argument('weights',type=Path,nargs='+')
    cli.add_argument('--workers',type=int,default=8)
    cli.add_argument('--probe',action='store_true',help='Check the interface only. No checkpoint selection.')
    a=cli.parse_args()
    if a.workers<1:cli.error('Positive worker count required')
    sessions=list(training_groups(['diagram','profiling','knowledge'],['dev'],a.probe))
    assert sessions and all(r['split']=='dev' for g in sessions for r in g)
    a.output.mkdir(parents=True,exist_ok=False)
    results=[]
    for archive in a.weights:
        record=replay(a.mode,archive,a.output,sessions,a.workers)
        results.append(record)
        print(a.mode,record,flush=True)
    assert all(r['counts']==results[0]['counts'] for r in results)
    summary=dict(mode=a.mode,split='dev',probe=a.probe,sessions=len(sessions),results=results)
    if not a.probe:
        # Do not aggregate modules or break ties after inspecting the outcomes.
        summary['bestByModule']={m:[r['weights'] for r in results if r['solved'][m]==max(x['solved'][m] for x in results)]
                                 for m in results[0]['counts']}
    (a.output/'selection.json').write_text(json.dumps(summary,indent=2)+'\n')
