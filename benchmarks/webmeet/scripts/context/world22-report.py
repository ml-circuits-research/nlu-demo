"""Compare trajectories on confirmed axes, with the previously used scoring rule."""
from collections import Counter
from pathlib import Path
from hashlib import sha256
from random import Random
import json
import sys

base = Path(__file__).resolve().parents[2]
root = base/'results/context'
folder = root/'world22'
read = lambda p:list(map(json.loads,p.read_bytes().splitlines()))
digest = lambda p:sha256(p.read_bytes()).hexdigest()
labels = base/'cases/context/verification/confirmed.jsonl'
refs = {(r['visitor'],r['turn']):r for r in read(labels)}
assert len(refs)==540
report = {'labels': digest(labels),'split':'development','arms':{}}
md = ['# Is the syntax of earlier exchanges helpful?', '',
      '[Protocol](../../../scripts/context/world22.md) · [Counts and hashes](counts.json) · [Jobs](jobs.txt) · [Full-history reference](../joint-100/same-weights.md)', '',
      'The two runs of each joint100 model share weights, questions, rVSS readings and initial worlds. Both accumulate the actual profile, including wrong estimates. The second run drops only the earlier question and reply readings before each decision sequence. Both keep the open question and the current answer. All first-turn decisions, calls, statuses and observations must match. The prepared first question is not a prediction. Future question options follow the published schedule. This is visible development, not an independent test.', '',
      '| Model | Earlier syntax | Right / 497 | Opposite / 497 | Right at end / 497 | Committed / 540 | Blocked / 540 | Over 20 decisions / 540 | Finished / 108 |',
      '|---|---|---:|---:|---:|---:|---:|---:|---:|']
diffs=[]
def score(t,v,ref):
    if t['status']!='committed' or t['decisions']>20:
        return 0,0
    def correct(x):
        return 0 if x is None or x==3 else (1 if x>3 else -1)*ref['author']
    now=[o['score'] for o in t['observations'] if o['axis']==ref['axis']]
    assert len(now)<=1
    return correct(now[0] if now else None),correct(v['final']['axes'].get(ref['axis']))

for mode,suffix,n in [('toolVSS','sum',2),('wireVSS','copied',6)]:
    name=mode+'-joint100-'+suffix
    original=root/'joint-100/visitors'/(name+'.jsonl')
    meta=json.loads(original.with_suffix('.summary.json').read_bytes())
    assert digest(original)==meta['results']
    paths=[folder/(name+f'-{i}-of-{n}.jsonl') for i in range(n)]
    rows=[r for p in paths for r in read(p)]
    reduced={v['id']:v for v in rows}
    assert len(rows)==len(reduced)==108
    counts=[Counter(),Counter()]
    paired=Counter()
    pairedByVisitor=[]
    seen=set()
    for f in read(original):
        s=reduced[f['id']]
        assert s['weights']==meta['weights']
        assert len(f['turns'])==len(s['turns'])==5
        for field in ('calls','decisions','observations','status','question'):
            assert f['turns'][0][field]==s['turns'][0][field],(f['id'],field)
        change=total=0
        for j,(a,b) in enumerate(zip(f['turns'],s['turns']),1):
            k=(f['id'],j)
            assert k not in seen and a['turn']==b['turn']==j
            seen.add(k)
            ref=refs[k]
            assert a['input']==b['input']==ref['input'] and a['expected']['axis']==ref['axis']
            for t,c in zip([a,b],counts):
                c[t['status']]+=1
                c['over20']+=t['decisions']>20
                if j==5:c['finished']+=t['status']=='committed'
            if ref['result']!='confirmed':continue
            assert ref['author']==a['expected']['direction']
            x,y=score(a,f,ref),score(b,s,ref)
            for (now,end),c in zip([x,y],counts):
                c['right']+=now==1
                c['opposite']+=now==-1
                c['end']+=end==1
            paired['won']+=y[0]==1 and x[0]!=1
            paired['lost']+=y[0]!=1 and x[0]==1
            paired['bothSigned']+=bool(x[0] and y[0])
            if x[0] and y[0]:
                paired['fullRightOnBoth']+=x[0]==1
                paired['reducedRightOnBoth']+=y[0]==1
            change+=(y[0]==1)-(x[0]==1)
            total+=1
        pairedByVisitor.append((change,total))
    assert seen==refs.keys() and sum(t for _,t in pairedByVisitor)==497
    assert counts[0]['right']=={'toolVSS':295,'wireVSS':221}[mode]
    rng=Random(731)
    def sample():
        group=rng.choices(pairedByVisitor,k=108)
        return 100*sum(d for d,t in group)/sum(t for d,t in group)
    interval=sorted(sample() for _ in range(10000))
    lo,hi=interval[249],interval[9749]
    paired['bootstrap95pp']=[lo,hi]
    for c,label in zip(counts,['full','omitted']):
        md.append('| '+mode+' | '+label+' | '+' | '.join(str(c[k]) for k in ('right','opposite','end','committed','blocked','over20','finished'))+' |')
    print(mode,counts,paired)
    diffs.append(f"* {mode} gained {paired['won']} and lost {paired['lost']} confirmed directions. Change {100*(paired['won']-paired['lost'])/497:+.1f} percentage points, descriptive interval [{lo:.1f}, {hi:.1f}]. Where both runs produced a direction, the full run got {paired['fullRightOnBoth']} right and the reduced run got {paired['reducedRightOnBoth']} right out of {paired['bothSigned']}.")
    report['arms'][mode]=dict(original=digest(original),shards={p.name:digest(p) for p in paths},
        full=counts[0],reduced=counts[1],paired=paired)
md+=['',*diffs,'','Directions use 497 confirmed answers. Blocked slots, rejected transactions and programs over 20 decisions receive no credit. Final direction reads the accumulated score for the same axis. The paired 95% percentile intervals resample 108 whole visitors 10,000 times, seed 731. They omit uncertainty from training and selection. The on-both count excludes abstentions and failures and can look better. Later inputs differ through earlier model choices. No retraining or history-only model was tested.']
for file,data in [('counts.json',json.dumps(report,indent=2)+'\n'),('README.md','\n'.join(md)+'\n')]:
    path=folder/file
    if '--check' in sys.argv:assert path.read_text()==data
    else:
        with path.open('x') as f:f.write(data)
