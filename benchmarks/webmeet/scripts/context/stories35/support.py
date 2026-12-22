"""Retrospective support analysis on stored annotations. Never imported by prediction or scoring."""
from collections import Counter,defaultdict
from hashlib import sha256
from itertools import permutations,product
from pathlib import Path
import json,sys
import numpy as np
web=Path(__file__).resolve().parents[3]
work=web.parents[2]
sys.path.insert(0,str(work/'wireVM-webmeet/tools/simulation/topology36'))
from census import training,graph,describe,save,read,digest,out
case=web/'cases/context/stories35'
folder=web/'results/context/stories35'
rows=lambda p:list(map(json.loads,p.read_bytes().splitlines()))
seeds=731,732,733
modes='toolVSS','wireVSS'
arms='replay','backward'
fields='family','ops','typed','ordered','unordered','graph'
metrics='firstVote','firstCall','opOverlap','callOverlap','matched','pass'
def characterize(scene,calls,after):
    # Links within the current request remain distinguishable from references to the original state.
    kinds={o['id']:'old-'+o['kind'] for o in scene['objects']}
    serial=scene['serial']
    atoms=[]
    for c in calls:
        a=c['args']
        key=':'.join([c['type']]+[a[t] for t in ('property','direction','relation') if t in a])
        refs=[(slot,a[slot]) for slot in ('from','to','target','anchor') if slot in a]
        if c['type'] in ('tool.draw-node','tool.draw-arrow'):
            serial+=1
            handle='obj'+str(serial)
            assert handle not in kinds
            kinds[handle]='new-'+('node' if c['type']=='tool.draw-node' else 'edge')
            refs.append(('created',handle))
        for _,ref in refs:assert ref in kinds
        atoms.append((key,refs))
    assert all(o['id'] in kinds and kinds[o['id']].endswith(o['kind']) for o in after['objects'])
    # Names, colours and other freely copied literal values are variables in all four program views.
    def encode(seq):
        mapping={}
        counts=Counter()
        output=[]
        for key,refs in seq:
            xs=[key]
            for slot,ref in refs:
                if ref not in mapping:
                    kind=kinds[ref]
                    counts[kind]+=1
                    mapping[ref]=kind+str(counts[kind])
                xs.append(slot+'='+mapping[ref])
            output.append(','.join(xs))
        return ' '.join(output)
    typed=' '.join(k for k,_ in atoms)
    ops=' '.join(c['type'] for c in calls)
    code=graph(after) if not scene['objects'] else None
    if code:family='open '+describe(code)['kind']
    elif 'tool.draw-delete' in ops:family='remove or replace'
    elif 'tool.draw-node' in ops or 'tool.draw-arrow' in ops:
        family='extend and edit' if any(c['type'] not in ('tool.draw-node','tool.draw-arrow') for c in calls) else 'extend'
    elif 'tool.draw-rename' in ops:family='rename and edit'
    elif any(kinds.get(c['args'].get('target'),'').endswith('edge') for c in calls):family='edit arrow'
    else:family='edit nodes'
    # For unordered signatures, permute all peers within a type and sort all typed tuples.
    # Skip unreferenced created objects in this search. They have no distinguishing constraints.
    relevant=defaultdict(set)
    for _,refs in atoms:
        for slot,ref in refs:
            if slot!='created':relevant[kinds[ref]].add(ref)
    def unordered(groups):
        names={r:kind+str(i+1) for kind,ids in zip(relevant,groups) for i,r in enumerate(ids)}
        parts=[]
        for key,refs in atoms:
            parts.append(','.join([key]+[s+'='+names.get(r,kinds[r]) for s,r in refs]))
        return ' '.join(sorted(parts))
    unordered_key=min(unordered(gs) for gs in product(*(permutations(sorted(v)) for v in relevant.values())))
    return dict(family=family,ops=ops,typed=typed,ordered=encode(atoms),unordered=unordered_key,graph=code)
def census():
    check=read(case/'check.json')
    for k in ('goals','proof'):
        assert digest((case/(k+'.jsonl')).read_bytes())==check[k]
    proof={r['id']:r for r in rows(case/'proof.jsonl')}
    cases=[]
    for r in rows(case/'goals.jsonl'):
        for t in r['turns']:
            p=proof[t['id']]
            features=characterize(p['before']['scene'],t['calls'],p['after']['scene'])
            cases.append(dict(id=t['id'],story=r['id'],length=len(t['calls']),signature=features,support={}))
    training_sets=training()
    for arm,source in training_sets.items():
        table=defaultdict(Counter)
        for t in source:
            sig=characterize(t['scene'],t['calls'],t['after'])
            for name,key in sig.items():
                if key is not None:table[name,key][t['parent']]+=1
        for r in cases:
            r['support'][arm]={}
            for name,key in r['signature'].items():
                if key is None:continue
                counts=table[name,key]
                r['support'][arm][name]=sum(counts.values())
                r['support'][arm][name+'Parents']=len(counts)
    for arm in ('editor','exchange'):
        old=read(out/(arm+'.json'))
        seq=old['sequences']
        ops=Counter()
        for k,v in seq.items():ops[' '.join(word.split(':')[0] for word in k.split())]+=v
        for r in cases:
            sig=r['signature']
            r['support'][arm]=dict(ops=ops[sig['ops']],typed=seq.get(sig['typed'],0))
    for r in cases:
        r['results']={}
        for a in arms:
            p=r['support'][a]
            assert p['ops']>=p['typed']>=p['ordered'] and p['unordered']>=p['ordered']
    for mode,arm,seed in product(modes,arms,seeds):
        key=f'{mode}-stories35-input4-{arm}-{seed}'
        run=folder/'runs'/key
        summary=read(run/'summary.json')
        assert summary['proof']==check['proof'] and summary['grades']==digest((run/'grades.jsonl').read_bytes())
        fit=read(work/'wireVM-webmeet/models'/mode/'weights/candidates/stories35'/(key+'.json'))
        assert fit['sha256']==summary['weights'] and fit['params']['corpus']==arm and fit['params']['seed']==seed
        grades=rows(run/'grades.jsonl')
        assert len(grades)==168==2*len(cases)
        for i,q in enumerate(grades):
            r=cases[i%len(cases)]
            assert q['id']==r['id'] and q['count']==r['length'] and q['story']==r['story']
            h=q['history']
            assert h==('own' if i<len(cases) else 'prepared')
            r['results'].setdefault(mode+'-'+arm+'-'+h,[]).append({k:int(q[k]) for k in metrics})
    return cases
def ranks(a):
    # Midranks for ties, along the final axis, including independent cluster resamples.
    order=np.argsort(a,axis=-1)
    aa=np.take_along_axis(a,order,-1)
    where=np.arange(a.shape[-1])
    diff=np.diff(aa,axis=-1)!=0
    start=np.maximum.accumulate(np.where(np.concatenate([np.ones_like(aa[...,:1],bool),diff],-1),where,0),axis=-1)
    end=np.minimum.accumulate(np.where(np.concatenate([diff,np.ones_like(aa[...,:1],bool)],-1),where,a.shape[-1])[...,::-1],axis=-1)[...,::-1]
    return np.take_along_axis((start+end)/2,np.argsort(order,axis=-1),-1)
def corr(x,y):
    a=x-x.mean(-1,keepdims=True)
    b=y-y.mean(-1,keepdims=True)
    den=np.sqrt((a*a).sum(-1)*(b*b).sum(-1))
    return np.divide((a*b).sum(-1),den,out=np.full_like(den,np.nan),where=den!=0)
def number(x):
    return round(float(x),5) if np.isfinite(x) else None
def associations(cases):
    rng=np.random.default_rng(731)
    result=[]
    for panel in ('all','openings','edits'):
        sample=[r for r in cases if panel=='all' or (panel=='openings')==bool(r['signature']['graph'])]
        n=len(sample)
        assert n in (84,14,70)
        blocks=defaultdict(list)
        for j,r in enumerate(sample):blocks[r['story']].append(j)
        assert len(blocks)==14 and len(set(map(len,blocks.values())))==1
        boot=np.asarray(list(blocks.values()))[rng.integers(14,size=(2000,14))].reshape(2000,n)
        indices=np.vstack((np.arange(n),boot))
        lengths=np.array([r['length'] for r in sample])
        def prepare(x):
            ranks_all=ranks(np.asarray(x)[indices])
            conditional=ranks_all[0].copy()
            for length in set(lengths):
                sl=lengths==length
                local=ranks(np.asarray(x)[sl])
                conditional[sl]=local-local.mean()
            return ranks_all,conditional
        for arm in ('backward','replay','change'):
            def measure(fn):
                if arm=='change':return [fn(r,'backward')-fn(r,'replay') for r in sample]
                return [fn(r,arm) for r in sample]
            keys=['family','ops','typed','ordered','unordered','orderedParents','unorderedParents']
            if panel=='openings':keys+=['graph','graphParents']
            X={k:prepare(measure(lambda r,a:r['support'][a][k])) for k in keys}
            for m,h,metric in product(modes,('own','prepared'),metrics):
                def value(r,a):
                    return sum(t[metric] for t in r['results'][m+'-'+a+'-'+h])/(r['length'] if metric in ('opOverlap','callOverlap','matched') else 1)
                y,yl=prepare(measure(value))
                for k,(x,xl) in X.items():
                    coef=corr(x,y)
                    valid=coef[1:][np.isfinite(coef[1:])]
                    interval=list(map(number,np.quantile(valid,[.025,.975]))) if len(valid) else None
                    result.append(dict(panel=panel,mode=m,arm=arm,history=h,exposure=k,outcome=metric,n=n,
                        rho=number(coef[0]),withinLength=number(corr(xl,yl)),validDraws=len(valid),interval=interval))
    return result
if __name__=='__main__':
    cases=census()
    save(folder/'support-cases.jsonl',''.join(json.dumps(r,separators=(',',':'))+'\n' for r in cases))
    for a in ['editor','exchange',*arms]:
        print(a,{k:sum(r['support'][a].get(k,0)>0 for r in cases) for k in fields if k in cases[0]['support'][a]},flush=True)
    results=associations(cases)
    save(folder/'associations.jsonl',''.join(json.dumps(r,separators=(',',':'))+'\n' for r in results))
