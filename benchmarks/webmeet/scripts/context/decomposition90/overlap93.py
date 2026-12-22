"""Compare already scored cases. No policy, labels or grade function changed."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import gzip,json,sys

root=Path(__file__).resolve().parents[3]/'results/context/decomposition90'
stage,baseline,name=sys.argv[1:]
def read(suite,trial):
    p=root/stage/trial/suite
    header=json.loads(p.with_suffix('.json').read_bytes())
    body=gzip.decompress(p.with_suffix('.jsonl.gz').read_bytes())
    assert sha256(body).hexdigest()==header['raw']
    data=list(map(json.loads,body.splitlines()))
    assert len(data)==header['n']==100
    return header,data

def repeats(row):
    # We can observe the exact same typed edit twice, but not whether a
    # visitor meant a repetition. Do not alter the application or its score.
    submitted={};changed={};events=[]
    for i,step in enumerate(row['steps']):
        done={r['position'] for r in step.get('receipts',[]) if r.get('status')=='changed'}
        for j,c in enumerate(step['calls'],1):
            if c['type'] not in ('tool.draw-node','tool.draw-shape','tool.draw-arrow','tool.draw-set',
                                  'tool.draw-scale','tool.draw-rename','tool.draw-delete','tool.draw-copy'):
                continue
            key=(c['type'],tuple(sorted(c['args'].items())))
            if key in submitted and submitted[key][0]!=i:
                events.append(dict(call=c,first=submitted[key],again=[i,j],bothChanged=key in changed and j in done))
            submitted.setdefault(key,[i,j])
            if j in done:changed.setdefault(key,[i,j])
    return events

def evaluate(suite):
    before,a=read(suite,baseline)
    after,b=read(suite,name)
    for k in ('weights','cases','readings','reader','grader'):assert before[k]==after[k],k
    summary=Counter()
    alterations=[]
    for x,y in zip(a,b,strict=True):
        assert all(x[k]==y[k] for k in ('id','expected','before','effects'))
        entry=dict(id=x['id'])
        for label,r in [('old',x),('new',y)]:
            rep=repeats(r)
            if rep:entry[label+'Repeats']=rep
            summary[label+'RepeatMessages']+=bool(rep)
            summary[label+'BothChanged']+=any(t['bothChanged'] for t in rep)
            summary[label+'RepeatCount']+=len(rep)
            for field in ['exact','success','unexpected','invoked']:
                summary[label+'_'+field]+=bool(r[field])
            summary[label+'RequestedMet']+=sum(r['hits'])
            summary[label+'Requested']+=len(r['hits'])
        for field in ['success','exact','unexpected','clean']:
            if bool(x[field])==bool(y[field]):continue
            entry[field]=s='gained' if y[field] else 'lost'
            summary[field+'_'+s]+=1
        if x['hits']!=y['hits']:entry.update(oldHits=x['hits'],newHits=y['hits'])
        if len(entry)>1:alterations.append(entry)
    print(suite,summary['old_success'],summary['new_success'],'requested',summary['oldRequestedMet'],
          summary['newRequestedMet'],'extras',summary['old_unexpected'],summary['new_unexpected'],
          'repeated',summary['oldRepeatMessages'],summary['newRepeatMessages'],'both changed',summary['newBothChanged'])
    return dict(source=before['raw'],trial=after['raw'],counts=summary,details=alterations)

report=dict(stage=stage,baseline=baseline,name=name,
    scope='Seen development only. Existing exact and clean board grades. Repeats count matching operation and typed arguments in separate parts, regardless of intent. A changed receipt need not mean a visible difference.',
    script=sha256(Path(__file__).read_bytes()).hexdigest(),
    results={k:evaluate(k) for k in ('controls','independent','dependent')})
body=json.dumps(report,indent=2)+'\n'
path=root/stage/('overlap-'+baseline+'-'+name+'.json')
if not path.exists():
    with path.open('x') as f:f.write(body)
assert path.read_text()==body
