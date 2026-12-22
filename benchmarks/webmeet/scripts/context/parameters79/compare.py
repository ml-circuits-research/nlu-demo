"""Compare free decoding, by fixture, including damage caused by a parameter rule."""
from collections import Counter
from hashlib import sha256
import gzip,json,sys,statistics
from pathlib import Path

web=Path(__file__).resolve().parents[3]
folder=web/'results/context/parameters79'
stage,setting,suite=sys.argv[1:4]
reference=sys.argv[4] if len(sys.argv)>4 else stage
key=lambda b:sha256(b).hexdigest()
fixtures=web/'cases/context/parameters79'/(suite+'.jsonl')
items=list(map(json.loads,fixtures.open()))
def load(tag,flags):
    path=folder/tag/flags
    meta=json.loads((path/(suite+'.json')).read_bytes())
    raw=gzip.decompress((path/(suite+'.jsonl.gz')).read_bytes())
    assert meta['raw']==key(raw) and meta['fixtures']==key(fixtures.read_bytes())
    rows=list(map(json.loads,raw.splitlines()))
    assert [r['id'] for r in rows]==[r['id'] for r in items]
    assert meta['exact']==sum(r['result']['exact'] for r in rows)
    assert meta['succeeded']==sum(sum(r['result']['hits']) for r in rows)
    return meta,rows
base,off=load(reference,'off')
current,on=load(stage,setting)
for k in ('readerId','fixtures','grader','script','mode','requested','messages'):assert current[k]==base[k],k
if reference==stage:
    assert base['weights']==current['weights'] and base['options']==current['options']
    assert all(a.get('input')==b.get('input') for a,b in zip(off,on,strict=True))
def stats(rows):
    counters=Counter()
    before=Counter()
    for a,b in rows:
        x,y=a['result'],b['result']
        counters.update(n=1,requested=len(x['hits']),before=sum(x['hits']),after=sum(y['hits']),
                        fullBefore=int(x['exact']),fullAfter=int(y['exact']),
                        gained=int(not x['exact'] and y['exact']),lost=int(x['exact'] and not y['exact']),
                        extraBefore=int(bool(x['extra'])),extraAfter=int(bool(y['extra'])),
                        wrongBefore=int(bool(x['wrong'])),wrongAfter=int(bool(y['wrong'])),
                        askedBefore=int(x['asked']),askedAfter=int(y['asked']),
                        clarificationBefore=int(x['clarified']),clarificationAfter=int(y['clarified']),
                        withoutRequestBefore=int(not x['hits'] and x['changed']),
                        withoutRequestAfter=int(not y['hits'] and y['changed']))
        if not a['calls']:before['no call']+=1
        for receipt in b.get('receipts',[]):
            q=receipt.get('resolution')
            if q:
                counters[q['rule']+'/'+q['decision']]+=1
                if q['guessed']:counters['fallback']+=1
    return dict(counters)
pairs=list(zip(off,on,strict=True))
groups={k:stats([(a,b) for a,b in pairs if a['category']==k]) for k in sorted(set(r['category'] for r in off))}
ids={label:[a['id'] for a,b in pairs if predicate(a['result'],b['result'])] for label,predicate in {
    'gained':lambda x,y:not x['exact'] and y['exact'],
    'lost':lambda x,y:x['exact'] and not y['exact'],
    'extraNew':lambda x,y:not x['extra'] and y['extra'],
    'extraAvoided':lambda x,y:x['extra'] and not y['extra']}.items()}
direction=Counter()
for row,case in zip(off,items,strict=True):
    if len(case['goals'])!=1 or case['goals'][0]['action']!='arrow':continue
    goal=case['goals'][0]
    ends=('obj'+str(goal['target']+1),'obj'+str(goal['to']+1))
    call=next((t['args'] for t in row['calls'] if t['type']=='tool.draw-arrow'),None)
    if not call:direction['missing']+=1
    else:
        pair=call['from'],call['to']
        direction['self' if pair[0]==pair[1] else 'right' if pair==ends else 'reversed' if pair==ends[::-1] else 'other']+=1
def latency(rows):
    values=sorted(r['elapsed'] for r in rows if r.get('elapsed'))
    return dict(n=len(values),medianMs=round(statistics.median(values),2),p95Ms=round(values[(95*len(values)-1)//100],2))
summary=dict(reference=reference,stage=stage,suite=suite,flags=setting,
             before=base['raw'],after=current['raw'],all=stats(pairs),groups=groups,ids=ids,
             firstArrowOff=direction,concurrentCpu={'before':latency(off),'after':latency(on)})
out=folder/stage/setting/(suite+'-against-'+reference+'-off.json')
if out.exists():assert json.loads(out.read_bytes())==summary
else:out.write_text(json.dumps(summary,indent=2)+'\n')
print(suite,summary['all'],direction)
