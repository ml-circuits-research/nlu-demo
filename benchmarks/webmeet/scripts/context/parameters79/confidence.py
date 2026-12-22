"""Audit existing tool receipts without touching the frozen board grader.

A matching lookup means the result is among the requested endpoints. This
is weaker than correct argument binding. Pair board-level results separately.
"""
from collections import Counter
from pathlib import Path
from hashlib import sha256
import gzip,json,sys
web=Path(__file__).resolve().parents[3]
tests=web/'cases/context/parameters79'
results=web/'results/context/parameters79'
variants=sys.argv[1:]
def load(path):
    body=gzip.decompress(path.read_bytes())
    meta=json.loads(path.with_suffix('').with_suffix('.json').read_text())
    assert sha256(body).hexdigest()==meta['raw']
    return meta,list(map(json.loads,body.splitlines()))
def outcome(hint,result,rule,goal):
    action=goal['action']
    key='obj'+str(goal['target']+1)
    to='obj'+str(goal.get('to',-2)+1)
    if rule=='lookup':return bool({key,to}&set(result.get('objects',[])))
    if rule=='arrow':return action=='arrow' and result['from']==key and result['to']==to
    if hint.get('target')!=key:return False
    if rule=='name':return action=='rename' and goal['value']==result['name']
    if rule=='property':return action==result['property'] and goal['value']==result['value']
    if rule=='size':
        if action=='scale':return result.get('direction')==goal['value']
        if action=='size':return result.get('size')==goal['value']
        if action=='dimensions':return all(result.get(k)==str(goal[k]) for k in ('width','height'))
    return False
for version in variants:
    folder=results/'revisions'/version
    controls={}
    for path in sorted(folder.glob('*/*/*.jsonl.gz')):
        stage,flags=path.parent.parent.name,path.parent.name
        suite=path.name.split('.')[0]
        manifest,rows=load(path)
        base,off=load(results/stage/'off'/path.name)
        prompts=(tests/(suite+'.jsonl')).read_bytes()
        assert manifest['weights']==base['weights'] and manifest['fixtures']==base['fixtures']==sha256(prompts).hexdigest()
        counts=Counter()
        changes=[]
        for q,b,r in zip(map(json.loads,prompts.splitlines()),off,rows,strict=True):
            assert q['id']==r['id']==b['id'] and r.get('input')==b.get('input')
            x,y=b['result'],r['result']
            counts.update(askedBefore=int(x['asked']),askedAfter=int(y['asked']),
                          extraBefore=int(bool(x['extra'])),extraAfter=int(bool(y['extra'])))
            for t in r.get('receipts',[]):
                a=t.get('resolution')
                if not a:continue
                rule=a['rule']
                counts[rule+'/'+a['confidence']+'/'+a['decision']]+=1
                if a['decision']=='ask':counts['questionsByRules']+=1
                if not a['overrode']:continue
                assert a['confidence']=='strong' and a['decision']=='rule'
                matching=[i for i,g in enumerate(q['goals']) if outcome(a['hint'],a['resolved'],rule,g)]
                counts[rule+'/overrides']+=1
                counts[rule+'/matchesRequestedArgument']+=int(bool(matching))
                counts[rule+'/appliedMatch']+=int(bool(matching) and t['status'] in ('found','changed'))
                changes.append(dict(id=q['id'],position=t['position'],rule=rule,related=matching,
                    status=t['status'],exactBefore=x['exact'],exactAfter=y['exact'],
                    extraBefore=x['extra'],extraAfter=y['extra']))
        controls[str(path.relative_to(folder))]=dict(raw=manifest['raw'],control=base['raw'],counts=counts,overrides=changes)
        print(suite,flags,{k:v for k,v in counts.items() if k.endswith(('overrides','appliedMatch','ByRules'))})
    assert controls
    dest=folder/'confidence.json'
    if dest.exists():assert json.loads(dest.read_text())==controls
    else:dest.write_text(json.dumps(controls,indent=2)+'\n')
